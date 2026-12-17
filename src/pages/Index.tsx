import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Crown, Users, DollarSign, Globe, Shield, BarChart3 } from 'lucide-react';
import { PAYMENT_TIERS } from '@/lib/constants';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <span className="font-display text-xl font-bold text-foreground">SponsorHub</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/sponsors">
              <Button variant="ghost" size="sm">View Sponsors</Button>
            </Link>
            <Link to="/auth">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-5xl md:text-6xl font-bold text-foreground mb-4 leading-tight">
          Showcase Your Brand<br />
          <span className="text-primary">Where It Matters</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Get your business featured with tiered sponsor slots. Higher contributions mean 
          bigger visibility. Transparent rankings, global reach, and an affiliate program 
          that rewards your network.
        </p>
        <div className="flex gap-3 justify-center">
          <Link to="/auth">
            <Button size="lg" className="font-display">Become a Sponsor</Button>
          </Link>
          <Link to="/sponsors">
            <Button variant="outline" size="lg">View Sponsors</Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="bg-card border-y">
        <div className="container mx-auto px-4 py-16">
          <h2 className="font-display text-3xl font-bold text-center mb-10">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: DollarSign, title: '5 Payment Tiers', desc: 'From $50 Starter slots to $5,000+ Platinum placements. Bigger payment = bigger, more prominent slot.' },
              { icon: Globe, title: 'Geo-Targeted Display', desc: 'Choose to display globally or in specific countries. Visitors see region-relevant sponsors by default.' },
              { icon: Users, title: '10-Level Affiliates', desc: 'Earn 10% on direct referrals and 1% on levels 2-10. Cash out at $100 minimum balance.' },
              { icon: Shield, title: 'Auto-Moderation', desc: 'Content is automatically screened. Links are scanned every 24 hours for security.' },
              { icon: BarChart3, title: 'Transparent Rankings', desc: 'Sponsors are ranked by total contribution. Top up anytime within 361 days to climb higher.' },
              { icon: Crown, title: 'Premium Features', desc: '$1,000+ unlocks external links and animated images. Maximum brand exposure guaranteed.' },
            ].map((feature, i) => (
              <div key={i} className="text-center p-6">
                <feature.icon className="h-10 w-10 text-primary mx-auto mb-4" />
                <h3 className="font-display font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Tiers */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="font-display text-3xl font-bold text-center mb-10">Sponsorship Tiers</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 max-w-4xl mx-auto">
          {PAYMENT_TIERS.map(tier => (
            <div key={tier.key} className="border rounded-lg p-4 text-center hover:border-primary transition-colors">
              <div
                className="mx-auto mb-3 bg-muted rounded border"
                style={{ width: tier.size / 4, height: tier.size / 4 }}
              />
              <h3 className="font-display font-bold">{tier.label}</h3>
              <p className="text-primary font-bold">
                ${tier.min}{tier.max === Infinity ? '+' : `-$${tier.max}`}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{tier.description}</p>
              <p className="text-xs text-muted-foreground">{tier.size}×{tier.size}px</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} SponsorHub. All rights reserved.</p>
          <p className="mt-1">Rankings are transparent and based solely on total contribution amount.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
