import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Phone, Mail, MapPin, MonitorSmartphone, CheckCircle2, Clock } from "lucide-react";
import { PageHero, PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BANKING_FAQS, CONTACT_DEPARTMENTS, SITE } from "@/lib/site-data";
import { useBanking } from "@/lib/banking/store";
import hqBuilding from "@/assets/hq-building.jpg";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Branches, ATMs & Contact — Summit Bank" },
      {
        name: "description",
        content:
          "Locate Summit Bank branches and ATMs, reach 24/7 customer support, or send a banking inquiry.",
      },
    ],
  }),
});

function ContactPage() {
  const { state, currentCustomer, updateState } = useBanking();
  const [name, setName] = useState(currentCustomer?.fullName ?? "");
  const [email, setEmail] = useState(currentCustomer?.email ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    if (currentCustomer) {
      updateState(
        (s) => ({
          ...s,
          supportTickets: [
            {
              id: `tkt-${Date.now()}`,
              ticketNumber: `SUP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
              customerId: currentCustomer.id,
              subject: subject.trim(),
              category: "general",
              status: "open",
              messages: [
                {
                  sender: name || currentCustomer.fullName,
                  role: "customer",
                  body: message.trim(),
                  timestamp: new Date().toISOString(),
                },
              ],
              createdAt: new Date().toISOString(),
            },
            ...s.supportTickets,
          ],
        }),
        "Support ticket created and linked to your profile.",
      );
    }
    setSubmitted(true);
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="Branches & Support"
        title="Find a branch, locate an ATM, or message our banking desk."
        intro="Our branch teams and 24/7 digital support specialists are ready to assist with accounts, cards, transfers, and lending."
        image={hqBuilding}
        alt="Summit Bank Branch"
      />

      {/* Department Directory */}
      <section className="py-12 bg-surface border-b border-border">
        <div className="container-page">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CONTACT_DEPARTMENTS.map((dept) => (
              <Card key={dept.name}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{dept.name}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-1.5 text-muted-foreground">
                  <p className="font-semibold text-foreground flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-primary" /> {dept.phone}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> {dept.email}
                  </p>
                  <p className="flex items-center gap-1.5 pt-1">
                    <Clock className="h-3.5 w-3.5" /> {dept.hours}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-background">
        <div className="container-page grid gap-8 lg:grid-cols-5">
          {/* Contact Form */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-xl">Send a Support Inquiry</CardTitle>
              <CardDescription>
                {currentCustomer
                  ? "Signed-in inquiries are automatically logged as support tickets in your Online Banking portal."
                  : "Our banking support desk responds within one business day."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="rounded-md border border-border bg-surface p-6 text-center space-y-3">
                  <CheckCircle2 className="h-10 w-10 text-primary mx-auto" />
                  <h3 className="text-lg font-bold">Inquiry Received</h3>
                  <p className="text-sm text-muted-foreground">
                    Thank you, {name || "valued customer"}. A Summit Bank representative will respond shortly.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSubmitted(false);
                      setSubject("");
                      setMessage("");
                    }}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Full Name</Label>
                      <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Alex Morgan" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email Address</Label>
                      <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Subject</Label>
                    <Input value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="Account opening, card inquiry, or wire transfer..." />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Message</Label>
                    <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="How can we help?" />
                  </div>
                  <Button type="submit">Submit Inquiry</Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Direct Channels & ATMs */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Headquarters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Corporate Office</p>
                    <p className="text-muted-foreground">{SITE.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Main Switchboard</p>
                    <p className="text-muted-foreground">{SITE.phone}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MonitorSmartphone className="h-4 w-4 text-primary" /> ATM Network &amp; Live Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {state.atms.map((atm) => (
                  <div key={atm.id} className="flex items-center justify-between border-b border-border last:border-0 pb-2 last:pb-0">
                    <div>
                      <p className="font-semibold text-foreground">{atm.location}</p>
                      <p className="font-mono text-muted-foreground">{atm.terminalId}</p>
                    </div>
                    <Badge variant={atm.status === "online" ? "default" : "secondary"}>{atm.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Branch Locator */}
      <section className="py-14 bg-surface border-y border-border">
        <div className="container-page">
          <h2 className="text-2xl font-bold tracking-tight mb-6 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" /> Our Physical Branches
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {state.branches.map((b) => (
              <Card key={b.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-primary">{b.branchCode}</span>
                    <Badge variant="outline">{b.status}</Badge>
                  </div>
                  <CardTitle className="text-base">{b.name}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground space-y-1">
                  <p>{b.address}, {b.city}</p>
                  <p className="text-foreground font-medium pt-1">{b.phone}</p>
                  <p>{b.email}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Help FAQ */}
      <section className="py-14 bg-background">
        <div className="container-page max-w-4xl">
          <h2 className="text-2xl font-bold tracking-tight mb-6">Quick Support Answers</h2>
          <Accordion type="single" collapsible className="rounded-md border border-border px-5">
            {BANKING_FAQS.slice(0, 4).map((item, idx) => (
              <AccordionItem key={item.q} value={`cfaq-${idx}`}>
                <AccordionTrigger className="text-left font-semibold text-sm">{item.q}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </PageShell>
  );
}
