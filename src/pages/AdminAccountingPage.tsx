import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Shield, ArrowLeft, Plus, Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import ChartOfAccountsTab from '@/components/accounting/ChartOfAccountsTab';
import JournalEntriesTab from '@/components/accounting/JournalEntriesTab';
import FinancialReportsTab from '@/components/accounting/FinancialReportsTab';
import VendorInvoicesTab from '@/components/accounting/VendorInvoicesTab';
import PayrollTab from '@/components/accounting/PayrollTab';
import PeriodsTab from '@/components/accounting/PeriodsTab';
import SponsorSalesTab from '@/components/accounting/SponsorSalesTab';

const AdminAccountingPage = () => {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [entities, setEntities] = useState<any[]>([]);
  const [selectedEntityId, setSelectedEntityId] = useState<string>('');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [entityDialogOpen, setEntityDialogOpen] = useState(false);
  const [entityForm, setEntityForm] = useState({ name: '', legal_name: '', entity_type: 'client', country_code: 'US', base_currency: 'USD' });
  const [entityLoading, setEntityLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    const checkAdmin = async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin');
      setIsAdmin(!!data && data.length > 0);
      setChecking(false);
    };
    checkAdmin();
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchEntities();
  }, [isAdmin]);

  useEffect(() => {
    if (selectedEntityId) fetchAll();
  }, [selectedEntityId]);

  const fetchEntities = async () => {
    const { data } = await supabase.functions.invoke('accounting', { body: { action: 'get_entities' } });
    const ents = data?.entities || [];
    setEntities(ents);
    if (ents.length > 0 && !selectedEntityId) {
      setSelectedEntityId(ents[0].id);
    }
  };

  const fetchAll = async () => {
    const [accRes, jeRes, invRes, prRes, perRes] = await Promise.all([
      supabase.functions.invoke('accounting', { body: { action: 'get_chart_of_accounts', entity_id: selectedEntityId } }),
      supabase.functions.invoke('accounting', { body: { action: 'get_journal_entries', entity_id: selectedEntityId } }),
      supabase.functions.invoke('accounting', { body: { action: 'get_vendor_invoices', entity_id: selectedEntityId } }),
      supabase.functions.invoke('accounting', { body: { action: 'get_payroll', entity_id: selectedEntityId } }),
      supabase.functions.invoke('accounting', { body: { action: 'get_periods', entity_id: selectedEntityId } }),
    ]);
    if (accRes.data?.accounts) setAccounts(accRes.data.accounts);
    if (jeRes.data?.entries) setEntries(jeRes.data.entries);
    if (invRes.data?.invoices) setInvoices(invRes.data.invoices);
    if (prRes.data?.payroll) setPayroll(prRes.data.payroll);
    if (perRes.data?.periods) setPeriods(perRes.data.periods);
  };

  const handleCreateEntity = async () => {
    setEntityLoading(true);
    const platformEntity = entities.find(e => e.entity_type === 'platform');
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: {
        action: 'create_entity',
        ...entityForm,
        parent_entity_id: entityForm.entity_type === 'client' && platformEntity ? platformEntity.id : null,
      },
    });
    if (error || data?.error) {
      toast({ title: 'Error', description: 'Failed to create entity', variant: 'destructive' });
    } else {
      // Seed chart of accounts
      await supabase.functions.invoke('accounting', {
        body: { action: 'seed_chart_of_accounts', entity_id: data.entity.id, entity_type: entityForm.entity_type },
      });
      toast({ title: 'Entity Created', description: `${entityForm.name} created with seeded chart of accounts` });
      setEntityDialogOpen(false);
      setEntityForm({ name: '', legal_name: '', entity_type: 'client', country_code: 'US', base_currency: 'USD' });
      fetchEntities();
    }
    setEntityLoading(false);
  };

  const selectedEntity = entities.find(e => e.id === selectedEntityId);

  if (loading || checking) return null;
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Access Denied</h2>
            <p className="text-muted-foreground mb-4">You don't have admin privileges.</p>
            <Link to="/dashboard"><Button>Back to Dashboard</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <span className="font-display text-xl font-bold">SponsorHub</span>
            <Badge variant="outline" className="ml-2">Accounting</Badge>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/admin/platform-accounting"><Button variant="outline" size="sm" className="gap-1"><Building2 className="h-4 w-4" /> AA Platform</Button></Link>
            <Link to="/admin"><Button variant="ghost" size="sm" className="gap-1"><ArrowLeft className="h-4 w-4" /> Admin</Button></Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-3xl font-bold">Accounting</h1>
          <div className="flex items-center gap-3">
            <Select value={selectedEntityId} onValueChange={setSelectedEntityId}>
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="Select Entity" />
              </SelectTrigger>
              <SelectContent>
                {entities.map(e => (
                  <SelectItem key={e.id} value={e.id}>
                    <span className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{e.entity_type}</Badge>
                      {e.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={entityDialogOpen} onOpenChange={setEntityDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> New Entity</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create New Entity</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Name</Label><Input value={entityForm.name} onChange={e => setEntityForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Acme Corp" /></div>
                  <div><Label>Legal Name</Label><Input value={entityForm.legal_name} onChange={e => setEntityForm(f => ({ ...f, legal_name: e.target.value }))} placeholder="e.g. Acme Corporation LLC" /></div>
                  <div>
                    <Label>Entity Type</Label>
                    <Select value={entityForm.entity_type} onValueChange={v => setEntityForm(f => ({ ...f, entity_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="platform">Platform (AA)</SelectItem>
                        <SelectItem value="client">Client Website</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Country</Label><Input value={entityForm.country_code} onChange={e => setEntityForm(f => ({ ...f, country_code: e.target.value }))} /></div>
                    <div><Label>Currency</Label><Input value={entityForm.base_currency} onChange={e => setEntityForm(f => ({ ...f, base_currency: e.target.value }))} /></div>
                  </div>
                  <Button onClick={handleCreateEntity} disabled={entityLoading || !entityForm.name || !entityForm.legal_name} className="w-full">
                    {entityLoading ? 'Creating...' : 'Create Entity & Seed CoA'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {selectedEntity && (
          <div className="mb-4 flex items-center gap-2">
            <Badge variant={selectedEntity.entity_type === 'platform' ? 'default' : 'secondary'}>
              {selectedEntity.entity_type === 'platform' ? '🏢 Platform' : '🌐 Client'}
            </Badge>
            <span className="text-muted-foreground text-sm">{selectedEntity.legal_name} • {selectedEntity.base_currency}</span>
          </div>
        )}

        {!selectedEntityId ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">Create or select an entity to view its accounting.</CardContent></Card>
        ) : (
          <Tabs defaultValue="coa">
            <TabsList className="mb-6 flex-wrap">
              <TabsTrigger value="coa">Chart of Accounts</TabsTrigger>
              <TabsTrigger value="journal">Journal Entries</TabsTrigger>
              <TabsTrigger value="reports">Financial Reports</TabsTrigger>
              <TabsTrigger value="sales">Sponsor Sales</TabsTrigger>
              <TabsTrigger value="invoices">Vendor Invoices</TabsTrigger>
              <TabsTrigger value="payroll">Payroll</TabsTrigger>
              <TabsTrigger value="periods">Periods</TabsTrigger>
            </TabsList>

            <TabsContent value="coa">
              <ChartOfAccountsTab accounts={accounts} entityId={selectedEntityId} onRefresh={fetchAll} />
            </TabsContent>
            <TabsContent value="journal">
              <JournalEntriesTab entries={entries} accounts={accounts} entityId={selectedEntityId} onRefresh={fetchAll} />
            </TabsContent>
            <TabsContent value="reports">
              <FinancialReportsTab entityId={selectedEntityId} />
            </TabsContent>
            <TabsContent value="sales">
              <SponsorSalesTab entityId={selectedEntityId} entities={entities} />
            </TabsContent>
            <TabsContent value="invoices">
              <VendorInvoicesTab invoices={invoices} entityId={selectedEntityId} onRefresh={fetchAll} />
            </TabsContent>
            <TabsContent value="payroll">
              <PayrollTab payroll={payroll} entityId={selectedEntityId} onRefresh={fetchAll} />
            </TabsContent>
            <TabsContent value="periods">
              <PeriodsTab periods={periods} entityId={selectedEntityId} onRefresh={fetchAll} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default AdminAccountingPage;
