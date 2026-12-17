import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Shield, CheckCircle, XCircle, DollarSign, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-destructive/20 text-destructive',
  expired: 'bg-muted text-muted-foreground',
  archived: 'bg-secondary text-secondary-foreground',
  completed: 'bg-green-100 text-green-800',
  processing: 'bg-blue-100 text-blue-800',
};

const AdminDashboardPage = () => {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [sponsors, setSponsors] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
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
    fetchData();
  }, [isAdmin]);

  const fetchData = async () => {
    const [sponsorRes, payoutRes] = await Promise.all([
      supabase.functions.invoke('admin-override', { body: { action: 'get_all_sponsors' } }),
      supabase.functions.invoke('admin-override', { body: { action: 'get_all_payouts' } }),
    ]);
    if (sponsorRes.data?.sponsors) setSponsors(sponsorRes.data.sponsors);
    if (payoutRes.data?.payouts) setPayouts(payoutRes.data.payouts);
  };

  const handleSponsorAction = async (sponsorId: string, action: 'approve' | 'reject', reason?: string) => {
    setActionLoading(sponsorId);
    const { data, error } = await supabase.functions.invoke('admin-override', {
      body: { action, sponsor_id: sponsorId, reason },
    });
    if (error || !data?.success) {
      toast({ title: 'Error', description: 'Action failed', variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: `Sponsor ${action}d` });
      fetchData();
    }
    setActionLoading(null);
  };

  const handlePayoutAction = async (payoutId: string, action: 'approve' | 'reject') => {
    setActionLoading(payoutId);
    const { data, error } = await supabase.functions.invoke('process-payout', {
      body: { action, payout_id: payoutId },
    });
    if (error || !data?.success) {
      toast({ title: 'Error', description: 'Action failed', variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: `Payout ${action}d` });
      fetchData();
    }
    setActionLoading(null);
  };

  const triggerScan = async () => {
    setActionLoading('scan');
    const { data, error } = await supabase.functions.invoke('scan-links');
    if (error) {
      toast({ title: 'Error', description: 'Scan failed', variant: 'destructive' });
    } else {
      toast({ title: 'Scan Complete', description: `Scanned ${data?.scanned || 0} links, archived ${data?.archived || 0} expired` });
      fetchData();
    }
    setActionLoading(null);
  };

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
            <Badge variant="outline" className="ml-2">Admin</Badge>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={triggerScan} disabled={actionLoading === 'scan'} className="gap-1">
              <RefreshCw className={cn("h-4 w-4", actionLoading === 'scan' && "animate-spin")} /> Run Link Scan
            </Button>
            <Link to="/admin/accounting"><Button variant="outline" size="sm">Accounting</Button></Link>
            <Link to="/dashboard"><Button variant="ghost" size="sm">Dashboard</Button></Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold mb-6">Admin Dashboard</h1>

        <Tabs defaultValue="sponsors">
          <TabsList className="mb-6">
            <TabsTrigger value="sponsors">Sponsors ({sponsors.length})</TabsTrigger>
            <TabsTrigger value="payouts">Payouts ({payouts.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="sponsors">
            <Card>
              <CardHeader>
                <CardTitle>All Sponsors</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Paid</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Link Scan</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sponsors.map(s => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <img src={s.image_url} alt="" className="w-8 h-8 rounded object-cover" onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }} />
                            <span className="font-medium">{s.business_name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {s.profiles?.email || s.user_id?.slice(0, 8)}
                        </TableCell>
                        <TableCell>${Number(s.total_paid).toFixed(2)}</TableCell>
                        <TableCell>{s.target_country}</TableCell>
                        <TableCell>
                          <Badge className={cn(statusColors[s.status] || '')}>{s.status}</Badge>
                          {s.rejection_reason && (
                            <p className="text-xs text-destructive mt-1">{s.rejection_reason}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">{s.link_scan_status || 'N/A'}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {(s.status === 'rejected' || s.status === 'pending') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSponsorAction(s.id, 'approve')}
                                disabled={actionLoading === s.id}
                                className="gap-1 text-green-700"
                              >
                                <CheckCircle className="h-3 w-3" /> Approve
                              </Button>
                            )}
                            {s.status === 'active' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const reason = prompt('Rejection reason:');
                                  if (reason) handleSponsorAction(s.id, 'reject', reason);
                                }}
                                disabled={actionLoading === s.id}
                                className="gap-1 text-destructive"
                              >
                                <XCircle className="h-3 w-3" /> Reject
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {sponsors.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          No sponsors yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payouts">
            <Card>
              <CardHeader>
                <CardTitle>Payout Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Requested</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payouts.map(p => (
                      <TableRow key={p.id}>
                        <TableCell>{p.profiles?.email || p.profile_id?.slice(0, 8)}</TableCell>
                        <TableCell className="font-medium">${Number(p.amount).toFixed(2)}</TableCell>
                        <TableCell>{p.payout_method}</TableCell>
                        <TableCell>
                          <Badge className={cn(statusColors[p.status] || '')}>{p.status}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          {p.status === 'pending' && (
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePayoutAction(p.id, 'approve')}
                                disabled={actionLoading === p.id}
                                className="gap-1 text-green-700"
                              >
                                <DollarSign className="h-3 w-3" /> Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePayoutAction(p.id, 'reject')}
                                disabled={actionLoading === p.id}
                                className="gap-1 text-destructive"
                              >
                                <XCircle className="h-3 w-3" /> Reject
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {payouts.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          No payout requests
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
