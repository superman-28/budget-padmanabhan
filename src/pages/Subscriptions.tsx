import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, CirclePause, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import AppShell from '@/components/AppShell';
import { SubscriptionFormDialog } from '@/components/SubscriptionFormDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { firestoreService } from '@/services/firestoreService';
import { subscriptionService } from '@/services/subscriptionService';
import type { Subscription, SubscriptionCycle, SubscriptionStatus } from '@/types/subscription';

type SubscriptionDraft = Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>;
type Category = { value: string; label: string; icon: string; color: string };

const cycleLabels: Record<SubscriptionCycle, string> = {
  weekly: 'week',
  monthly: 'month',
  quarterly: 'quarter',
  yearly: 'year',
};

const currency = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const displayDate = (value: string) => {
  try {
    return format(parseISO(value), 'MMM d, yyyy');
  } catch {
    return value;
  }
};

const Subscriptions = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);

  useEffect(() => {
    if (!user) return;
    const stopSubscriptions = subscriptionService.subscribeToSubscriptions(user.uid, (items) => {
      setSubscriptions(items);
      setLoading(false);
    });
    const stopCategories = firestoreService.subscribeToCategories(user.uid, setCategories);
    return () => { stopSubscriptions(); stopCategories(); };
  }, [user]);

  const active = useMemo(() => subscriptions.filter((item) => item.status === 'active'), [subscriptions]);
  const paused = useMemo(() => subscriptions.filter((item) => item.status === 'paused'), [subscriptions]);
  const cancelled = useMemo(() => subscriptions.filter((item) => item.status === 'cancelled'), [subscriptions]);
  const nextRenewal = active[0];

  const openAdd = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (subscription: Subscription) => { setEditing(subscription); setDialogOpen(true); };

  const saveSubscription = async (data: SubscriptionDraft) => {
    if (!user) return;
    setSaving(true);
    try {
      if (editing) {
        await subscriptionService.updateSubscription(user.uid, { ...editing, ...data });
        toast({ title: 'Subscription updated' });
      } else {
        await subscriptionService.addSubscription(user.uid, data);
        toast({ title: 'Subscription added' });
      }
      setDialogOpen(false);
      setEditing(null);
    } catch {
      toast({ title: 'Could not save subscription', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (subscription: Subscription, status: SubscriptionStatus) => {
    if (!user) return;
    try {
      await subscriptionService.updateSubscription(user.uid, { ...subscription, status });
      toast({ title: status === 'active' ? 'Subscription resumed' : status === 'paused' ? 'Subscription paused' : 'Marked as cancelled' });
    } catch {
      toast({ title: 'Could not update subscription', description: 'Please try again.', variant: 'destructive' });
    }
  };

  const removeSubscription = async (subscription: Subscription) => {
    if (!user) return;
    try {
      await subscriptionService.deleteSubscription(user.uid, subscription.id);
      toast({ title: 'Subscription removed', description: `${subscription.name} was removed from your tracker.` });
    } catch {
      toast({ title: 'Could not remove subscription', description: 'Please try again.', variant: 'destructive' });
    }
  };

  const renderList = (items: Subscription[], emptyMessage: string) => items.length === 0
    ? <p className="rounded-lg border border-dashed border-foreground/30 py-10 text-center text-sm text-muted-foreground">{emptyMessage}</p>
    : <div className="space-y-3">{items.map((subscription) => {
      const category = categories.find((item) => item.value === subscription.category);
      return <Card key={subscription.id} className="border-2 border-foreground shadow-sm">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-foreground bg-secondary text-secondary-foreground shadow-sm">
              <Repeat className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-display text-lg font-bold">{subscription.name}</h3>
                <Badge variant={subscription.status === 'active' ? 'default' : subscription.status === 'paused' ? 'secondary' : 'outline'} className="capitalize">{subscription.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{category ? `${category.icon} ${category.label}` : 'Uncategorized'} · <CalendarDays className="mr-1 inline h-3.5 w-3.5" />Next bill {displayDate(subscription.nextBillingDate)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <p className="font-display text-lg font-bold">{currency(subscription.amount)} <span className="text-sm font-medium text-muted-foreground">/ {cycleLabels[subscription.billingCycle]}</span></p>
            <div className="flex items-center gap-1">
              {subscription.status !== 'cancelled' && <Button variant="outline" size="icon" aria-label={subscription.status === 'paused' ? `Resume ${subscription.name}` : `Pause ${subscription.name}`} title={subscription.status === 'paused' ? 'Resume' : 'Pause'} onClick={() => updateStatus(subscription, subscription.status === 'paused' ? 'active' : 'paused')}>
                {subscription.status === 'paused' ? <Check className="h-4 w-4" /> : <CirclePause className="h-4 w-4" />}
              </Button>}
              {subscription.status !== 'cancelled' && <Button variant="outline" size="sm" onClick={() => updateStatus(subscription, 'cancelled')}>Mark cancelled</Button>}
              <Button variant="outline" size="icon" aria-label={`Edit ${subscription.name}`} onClick={() => openEdit(subscription)}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Remove ${subscription.name}`} onClick={() => removeSubscription(subscription)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>;
    })}</div>;

  if (loading) {
    return <AppShell><div className="flex min-h-[60vh] items-center justify-center"><div className="brutalist-card flex items-center gap-4 bg-card p-5"><div className="h-7 w-7 animate-spin rounded-full border-4 border-foreground border-t-primary" /><p className="font-medium">Loading subscriptions...</p></div></div></AppShell>;
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-5 sm:px-7 sm:py-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="icon" className="shrink-0" onClick={() => navigate('/')} aria-label="Back to dashboard"><ArrowLeft className="h-5 w-5" /></Button>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl"><Repeat className="h-6 w-6 text-primary" />Subscriptions</h1>
              <p className="hidden text-sm text-muted-foreground sm:block">Keep track of services, charges, and renewals.</p>
            </div>
          </div>
          <Button onClick={openAdd} className="shrink-0"><Plus className="mr-1.5 h-4 w-4" />Add subscription</Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="border-2 border-foreground bg-card shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm">Tracked</CardTitle></CardHeader><CardContent><p className="font-display text-2xl font-bold">{subscriptions.length}</p><p className="text-xs text-muted-foreground">All statuses</p></CardContent></Card>
          <Card className="border-2 border-foreground bg-primary shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm">Active</CardTitle></CardHeader><CardContent><p className="font-display text-2xl font-bold">{active.length}</p><p className="text-xs">Currently in use</p></CardContent></Card>
          <Card className="border-2 border-foreground bg-secondary shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm">Next renewal</CardTitle></CardHeader><CardContent><p className="truncate font-display text-lg font-bold">{nextRenewal?.name || 'None scheduled'}</p><p className="text-xs">{nextRenewal ? displayDate(nextRenewal.nextBillingDate) : 'Add an active subscription'}</p></CardContent></Card>
        </div>

        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="active" className="px-1 text-xs sm:text-sm">Active ({active.length})</TabsTrigger>
            <TabsTrigger value="paused" className="px-1 text-xs sm:text-sm">Paused ({paused.length})</TabsTrigger>
            <TabsTrigger value="cancelled" className="px-1 text-xs sm:text-sm">Cancelled ({cancelled.length})</TabsTrigger>
            <TabsTrigger value="all" className="px-1 text-xs sm:text-sm">All ({subscriptions.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="mt-4">{renderList(active, 'No active subscriptions yet.')}</TabsContent>
          <TabsContent value="paused" className="mt-4">{renderList(paused, 'No paused subscriptions.')}</TabsContent>
          <TabsContent value="cancelled" className="mt-4">{renderList(cancelled, 'No cancelled subscriptions.')}</TabsContent>
          <TabsContent value="all" className="mt-4">{renderList(subscriptions, 'Add your first subscription to start keeping track.')}</TabsContent>
        </Tabs>
      </div>
      <SubscriptionFormDialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditing(null); }} subscription={editing} categories={categories} saving={saving} onSubmit={saveSubscription} />
    </AppShell>
  );
};

export default Subscriptions;