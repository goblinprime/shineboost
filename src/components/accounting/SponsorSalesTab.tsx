import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Props {
  entityId: string;
  entities: any[];
}

const SponsorSalesTab = ({ entityId, entities }: Props) => {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState({
    client_entity_id: '',
    platform_entity_id: '',
    gross_amount: '',
    affiliate_total: '0',
    founding_member_share: '0',
  });
  const { toast } = useToast();

  const fetchSales = async () => {
    setLoading(true);
    const currentEntity = entities.find(e => e.id === entityId);
    const body: any = { action: 'get_sponsor_sales' };
    if (currentEntity?.entity_type === 'platform') {
      body.platform_entity_id = entityId;
    } else {
      body.client_entity_id = entityId;
    }
    const { data } = await supabase.functions.invoke('accounting', { body });
    setSales(data?.sales || []);
    setLoading(false);
  };

  const platformEntities = entities.filter(e => e.entity_type === 'platform');
  const clientEntities = entities.filter(e => e.entity_type === 'client');

  const handleRecordSale = async () => {
    setFormLoading(true);
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: {
        action: 'record_sponsor_sale',
        client_entity_id: form.client_entity_id,
        platform_entity_id: form.platform_entity_id,
        gross_amount: Number(form.gross_amount),
        affiliate_total: Number(form.affiliate_total || 0),
        founding_member_share: Number(form.founding_member_share || 0),
      },
    });
    if (error || data?.error) {
      toast({ title: 'Error', description: data?.error || 'Failed to record sale', variant: 'destructive' });
    } else {
      toast({ title: 'Sponsor Sale Recorded', description: `Gross: $${data.breakdown.gross_amount} | AA Fee: $${data.breakdown.platform_fee} | Client Net: $${data.breakdown.client_net}` });
      setOpen(false);
      fetchSales();
    }
    setFormLoading(false);
  };

  useEffect(() => { fetchSales(); }, [entityId]);

  const feePercent = form.platform_entity_id && form.gross_amount
    ? (Number(form.gross_amount) * 0.3)
    : 0;
  const clientRev = Number(form.gross_amount || 0) - feePercent;
  const clientNet = clientRev - Number(form.affiliate_total || 0) - Number(form.founding_member_share || 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Sponsor Sales ({sales.length})</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchSales} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> Record Sale</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Record Sponsor Sale (Dual-Ledger)</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Platform Entity (AA)</Label>
                  <Select value={form.platform_entity_id} onValueChange={v => setForm(f => ({ ...f, platform_entity_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select AA entity" /></SelectTrigger>
                    <SelectContent>
                      {platformEntities.map(e => (
                        <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Client Entity (Website)</Label>
                  <Select value={form.client_entity_id} onValueChange={v => setForm(f => ({ ...f, client_entity_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                    <SelectContent>
                      {clientEntities.map(e => (
                        <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Gross Amount ($)</Label><Input type="number" value={form.gross_amount} onChange={e => setForm(f => ({ ...f, gross_amount: e.target.value }))} placeholder="100.00" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Affiliate Commission</Label><Input type="number" value={form.affiliate_total} onChange={e => setForm(f => ({ ...f, affiliate_total: e.target.value }))} /></div>
                  <div><Label>Founding Member Share</Label><Input type="number" value={form.founding_member_share} onChange={e => setForm(f => ({ ...f, founding_member_share: e.target.value }))} /></div>
                </div>
                {form.gross_amount && (
                  <div className="bg-muted p-3 rounded text-sm space-y-1">
                    <div className="flex justify-between"><span>Gross Amount:</span><span className="font-medium">${Number(form.gross_amount).toFixed(2)}</span></div>
                    <div className="flex justify-between text-primary"><span>AA Platform Fee (30%):</span><span className="font-medium">${feePercent.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>Client Revenue:</span><span className="font-medium">${clientRev.toFixed(2)}</span></div>
                    <div className="flex justify-between text-muted-foreground"><span>– Affiliates:</span><span>${Number(form.affiliate_total || 0).toFixed(2)}</span></div>
                    <div className="flex justify-between text-muted-foreground"><span>– Founding Member:</span><span>${Number(form.founding_member_share || 0).toFixed(2)}</span></div>
                    <div className={cn("flex justify-between font-bold border-t pt-1", clientNet >= 0 ? 'text-green-700' : 'text-destructive')}>
                      <span>Client Net:</span><span>${clientNet.toFixed(2)}</span>
                    </div>
                  </div>
                )}
                <Button onClick={handleRecordSale} disabled={formLoading || !form.platform_entity_id || !form.client_entity_id || !form.gross_amount} className="w-full">
                  {formLoading ? 'Recording...' : 'Record Sale & Post Journal Entries'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Gross</TableHead>
              <TableHead>AA Fee</TableHead>
              <TableHead>Client Rev</TableHead>
              <TableHead>Affiliates</TableHead>
              <TableHead>Founder</TableHead>
              <TableHead>Client Net</TableHead>
              <TableHead>Recognition</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.map((s: any) => (
              <TableRow key={s.id}>
                <TableCell className="text-sm">{new Date(s.sale_date).toLocaleDateString()}</TableCell>
                <TableCell className="font-medium">${Number(s.gross_amount).toFixed(2)}</TableCell>
                <TableCell className="text-primary">${Number(s.platform_fee).toFixed(2)}</TableCell>
                <TableCell>${Number(s.client_revenue).toFixed(2)}</TableCell>
                <TableCell className="text-sm">${Number(s.affiliate_total).toFixed(2)}</TableCell>
                <TableCell className="text-sm">${Number(s.founding_member_share).toFixed(2)}</TableCell>
                <TableCell className="font-medium">${Number(s.client_net).toFixed(2)}</TableCell>
                <TableCell>
                  <Badge variant={s.fully_recognized ? 'default' : 'secondary'} className="text-xs">
                    {s.days_recognized}/365 {s.fully_recognized ? '✓' : ''}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {sales.length === 0 && (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No sponsor sales recorded</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default SponsorSalesTab;
