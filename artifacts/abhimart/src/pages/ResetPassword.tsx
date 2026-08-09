import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useResetPassword } from "@abhimart/api-client";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const resetSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm password is required"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ResetFormValues = z.infer<typeof resetSchema>;

export default function ResetPassword() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const token = searchParams.get("token") || "";
  
  const { toast } = useToast();
  
  const resetMutation = useResetPassword({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Password reset successful",
          description: "You can now login with your new password.",
        });
        setLocation("/login");
      },
      onError: (error: any) => {
        toast({
          title: "Reset failed",
          description: error?.data?.error || "Invalid or expired token",
          variant: "destructive",
        });
      }
    }
  });

  const form = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  function onSubmit(data: ResetFormValues) {
    if (!token) {
      toast({
        title: "Missing token",
        description: "Password reset token is missing from the URL.",
        variant: "destructive"
      });
      return;
    }
    
    resetMutation.mutate({ 
      data: { 
        token, 
        password: data.password 
      } 
    });
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-muted/30">
        <Card className="w-full max-w-md shadow-xl border-border/50 text-center py-8">
          <CardTitle className="text-xl mb-4 text-destructive">Invalid Link</CardTitle>
          <CardDescription className="mb-6">
            The password reset link is missing or invalid.
          </CardDescription>
          <Link href="/forgot-password">
            <Button>Request a new link</Button>
          </Link>
          </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-muted/30">
      <Card className="w-full max-w-md shadow-xl border-border/50">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold tracking-tight text-primary">Create new password</CardTitle>
          <CardDescription>
            Your new password must be different from previous used passwords.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} className="h-11" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} className="h-11" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full h-11 text-base font-semibold mt-2" disabled={resetMutation.isPending}>
                {resetMutation.isPending ? "Resetting password..." : "Reset password"}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Link href="/login" className="text-sm text-primary font-semibold hover:underline">
            Back to login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
