import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Shield, ArrowLeft, Building2, DollarSign, Users, TrendingUp, BarChart3 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import FinancialReportsTab from '@/components/accounting/FinancialReportsTab';

const PlatformAccountingPage = () => {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [platformEntity, setPlatformEntity] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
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
    fetchPlatformEntity();
  }, [isAdmin]);

  useEffect(() => {
    if (!platformEntity) return;
    fetchAll();
  }, [platformEntity, startDate, endDate]);

  const fetchPlatformEntity = async () => {
    const { data } = await supabase.functions.invoke('accounting', { body: { action: 'get_entities' } });
    const platform = (data?.entities || []).find((e: any) => e.entity_type === 'platform');
    setPlatformEntity(platform || null);
  };

  const fetchAll = async () => {
    if (!platformEntity) return;
    const [analyticsRes, clientsRes, salesRes, settlementsRes] = await Promise.all([
      supabase.functions.invoke('accounting', {
        body: { action: 'platform_analytics', platform_entity_id: platformEntity.id, start_date: startDate, end_date: endDate },
      }),
      supabase.functions.invoke('accounting', {
        body: { action: 'get_platform_clients', platform_entity_id: platformEntity.id },
      }),
      supabase.functions.invoke('accounting', {
        body: { action: 'get_sponsor_sales', platform_entity_id: platformEntity.id },
      }),
      supabase.functions.invoke('accounting', {
        body: { action: 'get_settlements', platform_entity_id: platformEntity.id },
      }),
    ]);
    if (analyticsRes.data) setAnalytics(analyticsRes.data);
    if (clientsRes.data?.clients) setClients(clientsRes.data.clients);
    if (salesRes.data?.sales) setSales(salesRes.data.sales);
    if (settlementsRes.data?.settlements) setSettlements(settlementsRes.data.settlements);
  };

  const runRevenueRecognition = async () => {
    const { data, error } = await supabase.functions.invoke('accounting', {
      body: { action: 'run_revenue_recognition' },
    });
    if (error) {
      toast({ title: 'Error', variant: 'destructive' });
    } else {
      toast({ title: 'Revenue Recognition Complete', description: `Recognized ${data?.recognized || 0} sales` });
      fetchAll();
    }
  };

  if (loading || checking) return null;
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Access Denied</h2>
            <Link to="/dashboard"><Button>Back to Dashboard</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!platformEntity) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">No Platform Entity</h2>
            <p className="text-muted-foreground mb-4">Create a Platform (AA) entity first in the Accounting page.</p>
            <Link to="/admin/accounting"><Button>Go to Accounting</Button></Link>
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
            <Badge className="ml-2 bg-primary/10 text-primary">AA Platform</Badge>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={runRevenueRecognition}>Run Revenue Recognition</Button>
            <Link to="/admin/accounting"><Button variant="ghost" size="sm" className="gap-1"><ArrowLeft className="h-4 w-4" /> Accounting</Button></Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold">AA Platform Accounting</h1>
            <p className="text-muted-foreground">{platformEntity.legal_name} • {platformEntity.base_currency}</p>
          </div>
          <div className="flex items-center gap-3">
            <div><Label className="text-xs">From</Label><Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-[150px]" /></div>
            <div><Label className="text-xs">To</Label><Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-[150px]" /></div>
          </div>
        </div>

        {/* KPI Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1"><BarChart3 className="h-4 w-4" />Total Ad Sales</div>
                <p className="text-2xl font-bold">${analytics.total_gross?.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">{analytics.sale_count} sales</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-primary text-sm mb-1"><DollarSign className="h-4 w-4" />Platform Revenue (30%)</div>
                <p className="text-2xl font-bold text-primary">${analytics.total_platform_fee?.toFixed(2)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1"><TrendingUp className="h-4 w-4" />Client Revenue (70%)</div>
                <p className="text-2xl font-bold">${analytics.total_client_revenue?.toFixed(2)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1"><Users className="h-4 w-4" />Active Clients</div>
                <p className="text-2xl font-bold">{analytics.active_clients}</p>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="overview">
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Platform Overview</TabsTrigger>
            <TabsTrigger value="clients">Client Websites</TabsTrigger>
            <TabsTrigger value="settlements">Settlements</TabsTrigger>
            <TabsTrigger value="reports">Financial Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader><CardTitle>Recent Sponsor Sales</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Gross</TableHead>
                      <TableHead>AA Fee (30%)</TableHead>
                      <TableHead>Client Revenue</TableHead>
                      <TableHead>Client Net</TableHead>
                      <TableHead>Recognition</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales.slice(0, 20).map((s: any) => (
                      <TableRow key={s.id}>
                        <TableCell className="text-sm">{new Date(s.sale_date).toLocaleDateString()}</TableCell>
                        <TableCell className="font-medium">${Number(s.gross_amount).toFixed(2)}</TableCell>
                        <TableCell className="text-primary font-medium">${Number(s.platform_fee).toFixed(2)}</TableCell>
                        <TableCell>${Number(s.client_revenue).toFixed(2)}</TableCell>
                        <TableCell>${Number(s.client_net).toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant={s.fully_recognized ? 'default' : 'secondary'} className="text-xs">
                            {s.days_recognized}/365
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {sales.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No sales yet</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="clients">
            <Card>
              <CardHeader><CardTitle>Client Websites ({clients.length})</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Legal Name</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Fee %</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clients.map((c: any) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.client?.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.client?.legal_name}</TableCell>
                        <TableCell>{c.client?.country_code}</TableCell>
                        <TableCell>{c.service_fee_percent}%</TableCell>
                        <TableCell>
                          <Badge variant={c.is_active ? 'default' : 'secondary'}>{c.is_active ? 'Active' : 'Inactive'}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {clients.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No clients yet. Add client entities in Accounting.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settlements">
            <Card>
              <CardHeader><CardTitle>Settlement Records</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {settlements.map((s: any) => (
                      <TableRow key={s.id}>
                        <TableCell>{new Date(s.settlement_date).toLocaleDateString()}</TableCell>
                        <TableCell className="font-medium">${Number(s.amount).toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant={s.status === 'completed' ? 'default' : 'secondary'}>{s.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {settlements.length === 0 && (
                      <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">No settlements yet</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports">
            <FinancialReportsTab entityId={platformEntity.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default PlatformAccountingPage;
