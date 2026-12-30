import { useEffect, useState } from 'react';
import { CalendarClock, Check, ChevronDown, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { firestoreService } from '@/services/firestoreService';
import { useToast } from '@/hooks/use-toast';
import type { RecurringBill } from '@/types/recurringBill';

interface RecurringBillsProps {
  userId: string;
  categories: Array<{ value: string; label: string; icon: string; color: string }>;
}

const currency = (value: number) => '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const RecurringBills = ({ userId, categories }: RecurringBillsProps) => {
  const { toast } = useToast();
  const [bills, setBills] = useState<RecurringBill[]>([]);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('1');
  const [category, setCategory] = useState('uncategorized');
  const [saving, setSaving] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDueDay, setEditDueDay] = useState('');
  const [editCategory, setEditCategory] = useState('uncategorized');

  useEffect(() => firestoreService.subscribeToRecurringBills(userId, setBills), [userId]);

  const addBill = async (event: React.FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    const day = Number(dueDay);
    if (!name.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0 || !Number.isInteger(day) || day < 1 || day > 31) {
      toast({ title: 'Check bill details', description: 'Enter a bill name, positive amount, and due day from 1 to 31.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      await firestoreService.addRecurringBill(userId, { name: name.trim(), amount: numericAmount, dueDay: day, category });
      setName(''); setAmount('');
      toast({ title: 'Recurring bill added', description: 'It will appear in each month’s cash-flow outlook.' });
    } catch {
      toast({ title: 'Could not save bill', description: 'Please try again.', variant: 'destructive' });
    } finally { setSaving(false); }
  };

  const startEdit = (bill: RecurringBill) => {
    setEditingBill(bill);
    setEditName(bill.name);
    setEditAmount(String(bill.amount));
    setEditDueDay(String(bill.dueDay));
    setEditCategory(bill.category || 'uncategorized');
  };

  const saveEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingBill) return;
    const numericAmount = Number(editAmount);
    const day = Number(editDueDay);
    if (!editName.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0 || !Number.isInteger(day) || day < 1 || day > 31) {
      toast({ title: 'Check bill details', description: 'Enter a bill name, positive amount, and due day from 1 to 31.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      await firestoreService.updateRecurringBill(userId, {
        ...editingBill,
        name: editName.trim(),
        amount: numericAmount,
        dueDay: day,
        category: editCategory,
      });
      setEditingBill(null);
      toast({ title: 'Recurring bill updated' });
    } catch {
      toast({ title: 'Could not update bill', description: 'Please try again.', variant: 'destructive' });
    } finally { setSaving(false); }
  };

  const removeBill = async (bill: RecurringBill) => {
    try {
      await firestoreService.deleteRecurringBill(userId, bill.id);
      toast({ title: 'Recurring bill removed', description: bill.name + ' is no longer included in the outlook.' });
    } catch {
      toast({ title: 'Could not remove bill', description: 'Please try again.', variant: 'destructive' });
    }
  };

  return <Card className="border-2 border-foreground shadow-sm">
    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
      <div className="min-w-0">
        <CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-5 w-5 text-primary" />Recurring bills</CardTitle>
        <p className="mt-1 text-xs text-muted-foreground">Add regular monthly bills to see what’s coming due.</p>
      </div>
      <Button variant="ghost" size="icon" aria-label={collapsed ? 'Expand recurring bills' : 'Collapse recurring bills'} aria-expanded={!collapsed} aria-controls="recurring-bills-content" onClick={() => setCollapsed((value) => !value)}>
        <ChevronDown className={`h-4 w-4 transition-transform ${collapsed ? '-rotate-90' : 'rotate-0'}`} />
      </Button>
    </CardHeader>
    {!collapsed && <CardContent id="recurring-bills-content" className="space-y-4">
      <form onSubmit={addBill} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label htmlFor="recurring-name">Bill name</Label><Input id="recurring-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Internet" /></div>
        <div className="space-y-1"><Label htmlFor="recurring-amount">Amount</Label><Input id="recurring-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="999" /></div>
        <div className="space-y-1"><Label htmlFor="recurring-day">Due day</Label><Input id="recurring-day" type="number" min="1" max="31" value={dueDay} onChange={(e) => setDueDay(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="recurring-category">Category</Label><select id="recurring-category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="uncategorized">Uncategorized</option>{categories.map((item) => <option key={item.value} value={item.value}>{item.icon} {item.label}</option>)}</select></div>
        <div className="sm:col-span-2"><Button type="submit" disabled={saving} className="w-full sm:w-auto"><Plus className="mr-1.5 h-4 w-4" />Add bill</Button></div>
      </form>
      {bills.length === 0 ? <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">No recurring bills yet.</p> : <ul className="divide-y rounded-md border">{bills.map((bill) => <li key={bill.id} className="px-3 py-2">
        {editingBill?.id === bill.id ? (
          <form onSubmit={saveEdit} className="grid gap-2 sm:grid-cols-2">
            <Input aria-label="Bill name" value={editName} onChange={(event) => setEditName(event.target.value)} />
            <Input aria-label="Bill amount" type="number" min="0.01" step="0.01" value={editAmount} onChange={(event) => setEditAmount(event.target.value)} />
            <Input aria-label="Bill due day" type="number" min="1" max="31" value={editDueDay} onChange={(event) => setEditDueDay(event.target.value)} />
            <select aria-label="Bill category" value={editCategory} onChange={(event) => setEditCategory(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="uncategorized">Uncategorized</option>{categories.map((item) => <option key={item.value} value={item.value}>{item.icon} {item.label}</option>)}</select>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" size="sm" disabled={saving}><Check className="mr-1 h-4 w-4" />Save</Button>
              <Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => setEditingBill(null)}><X className="mr-1 h-4 w-4" />Cancel</Button>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><p className="truncate text-sm font-medium">{bill.name}</p><p className="text-xs text-muted-foreground">Due day {bill.dueDay} · {bill.category}</p></div>
            <div className="flex shrink-0 items-center gap-1.5"><span className="text-sm font-semibold">{currency(bill.amount)}</span><Button type="button" variant="ghost" size="icon" aria-label={'Edit ' + bill.name} onClick={() => startEdit(bill)}><Pencil className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={'Remove ' + bill.name} onClick={() => removeBill(bill)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>
          </div>
        )}
      </li>)}</ul>}
    </CardContent>}
  </Card>;
};
