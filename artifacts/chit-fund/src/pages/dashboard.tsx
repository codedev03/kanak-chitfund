import React from "react";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Layout } from "@/components/layout";
import { ArrowUpRight, Clock, Users, BookOpen, Banknote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading, error } = useGetDashboardSummary();

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Overview</h1>
          <p className="text-muted-foreground mt-1 text-sm">A summary of all your active groups and collections.</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="h-4 w-24 bg-muted rounded"></div>
                  <div className="h-4 w-4 bg-muted rounded"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-20 bg-muted rounded mb-2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <div className="bg-destructive/10 text-destructive p-4 rounded-md">
            Error loading dashboard summary.
          </div>
        ) : summary ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Collected</CardTitle>
                  <Banknote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono tracking-tight">{formatCurrency(summary.total_collected)}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Pending This Month</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono tracking-tight text-destructive">{formatCurrency(summary.pending_this_month)}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Active Groups</CardTitle>
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono tracking-tight">{summary.active_groups}</div>
                  <p className="text-xs text-muted-foreground mt-1">Out of {summary.total_groups} total</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Members</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono tracking-tight">{summary.total_members}</div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-2">
              <Card className="col-span-1">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Contributions</CardTitle>
                  <CardDescription>Latest payments across all groups</CardDescription>
                </CardHeader>
                <CardContent>
                  {summary.recent_contributions.length === 0 ? (
                    <div className="text-sm text-muted-foreground py-4 text-center border border-dashed rounded-md">No recent contributions</div>
                  ) : (
                    <div className="space-y-4">
                      {summary.recent_contributions.map((contribution) => (
                        <div key={contribution.id} className="flex items-center justify-between border-b last:border-0 pb-4 last:pb-0">
                          <div>
                            <p className="text-sm font-medium">{contribution.member_name}</p>
                            <p className="text-xs text-muted-foreground">Month {contribution.month_number} &middot; {contribution.paid_on ? formatDate(contribution.paid_on) : 'Unknown date'}</p>
                          </div>
                          <div className="font-mono text-sm font-semibold text-primary">
                            +{formatCurrency(contribution.amount_paid)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="col-span-1">
                <CardHeader>
                  <CardTitle className="text-lg">Upcoming Auctions</CardTitle>
                  <CardDescription>Groups needing an auction this month</CardDescription>
                </CardHeader>
                <CardContent>
                  {summary.upcoming_auctions.length === 0 ? (
                    <div className="text-sm text-muted-foreground py-4 text-center border border-dashed rounded-md">No upcoming auctions</div>
                  ) : (
                    <div className="space-y-4">
                      {summary.upcoming_auctions.map((group) => (
                        <div key={group.id} className="flex items-center justify-between border-b last:border-0 pb-4 last:pb-0">
                          <div>
                            <Link href={`/groups/${group.id}`} className="text-sm font-medium hover:underline text-primary">
                              {group.name}
                            </Link>
                            <p className="text-xs text-muted-foreground">Month {group.months_completed + 1} of {group.duration_months}</p>
                          </div>
                          <Link href={`/groups/${group.id}/auctions`} className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded hover:bg-secondary/80 flex items-center gap-1">
                            Record <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </Layout>
  );
}