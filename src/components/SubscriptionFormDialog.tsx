import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Subscription, SubscriptionCycle, SubscriptionStatus } from '@/types/subscription';

interface SubscriptionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: Subscription | null;
  categories: Array<{ value: string; label: string; icon: string }>;
  saving: boolean;
  onSubmit: (data: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

const today = () => new Date().toISOString().slice(0, 10);

export const SubscriptionFormDialog = ({
  open,
  onOpenChange,
  subscription,
  categories,
  saving,
  onSubmit,
}: SubscriptionFormDialogProps) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [billingCycle, setBillingCycle] = useState<SubscriptionCycle>('monthly');
  const [nextBillingDate, setNextBillingDate] = useState(today());
  const [category, setCategory] = useState('uncategorized');
  const [status, setStatus] = useState<SubscriptionStatus>('active');

  useEffect(() => {
    if (!open) return;
    if (subscription) {
      setName(subscription.name);
      setAmount(String(subscription.amount));
      setBillingCycle(subscription.billingCycle);
      setNextBillingDate(subscription.nextBillingDate);
      setCategory(subscription.category || 'uncategorized');
      setStatus(subscription.status);
      return;
    }
    setName('');
    setAmount('');
    setBillingCycle('monthly');
    setNextBillingDate(today());
    setCategory(categories[0]?.value || 'uncategorized');
    setStatus('active');
  }, [open, subscription, categories]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await onSubmit({
      name: name.trim(),
      amount: Number(amount),
      billingCycle,
      nextBillingDate,
      category,
      status,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{subscription ? 'Edit subscription' : 'Add subscription'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subscription-name">Service name</Label>
            <Input id="subscription-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Streaming, music, or software" required maxLength={80} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="subscription-amount">Amount (₹)</Label>
              <Input id="subscription-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="199" required />
            </div>
            <div className="space-y-2">
              <Label>Billing cycle</Label>
              <Select value={billingCycle} onValueChange={(value) => setBillingCycle(value as SubscriptionCycle)}>
                <SelectTrigger aria-label="Billing cycle"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="subscription-next-date">Next billing date</Label>
              <Input id="subscription-next-date" type="date" value={nextBillingDate} onChange={(event) => setNextBillingDate(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="uncategorized">Uncategorized</SelectItem>
                  {categories.map((item) => <SelectItem key={item.value} value={item.value}>{item.icon} {item.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as SubscriptionStatus)}>
              <SelectTrigger aria-label="Subscription status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">This only updates your tracker; it does not change the service account.</p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : subscription ? 'Save changes' : 'Add subscription'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};