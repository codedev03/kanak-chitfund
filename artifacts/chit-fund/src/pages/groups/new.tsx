import React from "react";
import { useLocation } from "wouter";
import { useCreateGroup, getListGroupsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(1, "Group name is required"),
  contribution_amount: z.coerce.number().min(1, "Amount must be positive"),
  total_amount: z.coerce.number().min(1, "Total amount must be positive"),
  duration_months: z.coerce.number().min(1, "Duration must be positive"),
  start_date: z.string().min(1, "Start date is required"),
});

export default function NewGroup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createGroup = useCreateGroup();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      contribution_amount: 0,
      total_amount: 0,
      duration_months: 12,
      start_date: new Date().toISOString().split('T')[0],
    },
  });

  const watchAmount = form.watch("contribution_amount");
  const watchDuration = form.watch("duration_months");

  // Auto-calculate total
  React.useEffect(() => {
    if (watchAmount && watchDuration) {
      form.setValue("total_amount", watchAmount * watchDuration);
    }
  }, [watchAmount, watchDuration, form]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    createGroup.mutate({ data: values }, {
      onSuccess: (group) => {
        queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
        toast({
          title: "Group created",
          description: `Successfully created ${group.name}`,
        });
        setLocation(`/groups/${group.id}`);
      },
      onError: (err) => {
        toast({
          title: "Error",
          description: "Failed to create group",
          variant: "destructive",
        });
      }
    });
  }

  return (
    <Layout>
      <div className="mb-6">
        <Link href="/groups" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Groups
        </Link>
        <h1 className="text-3xl font-serif font-bold text-foreground">New Chit Group</h1>
        <p className="text-muted-foreground mt-1 text-sm">Initialize a new rotating savings fund.</p>
      </div>

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-serif">Group Details</CardTitle>
            <CardDescription>Set the financial parameters for this fund. These cannot be easily changed once started.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Group Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Navratri 2024 Fund" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="contribution_amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Monthly Contribution</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="5000" {...field} />
                        </FormControl>
                        <FormDescription>Amount each member pays per month.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="duration_months"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (Months)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="12" {...field} />
                        </FormControl>
                        <FormDescription>This determines the number of members needed.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="total_amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Prize Pool</FormLabel>
                        <FormControl>
                          <Input type="number" readOnly className="bg-muted/50 font-mono" {...field} />
                        </FormControl>
                        <FormDescription>Calculated automatically.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="start_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button 
                    type="submit" 
                    disabled={createGroup.isPending}
                    className="w-full sm:w-auto"
                  >
                    {createGroup.isPending ? "Creating..." : "Create Group Ledger"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}