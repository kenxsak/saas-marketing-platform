
"use client";

import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle } from 'lucide-react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import type { Lead } from '@/lib/mock-data';
import { useAuth } from '@/hooks/use-auth';
import { triggerAutomation } from '@/app/actions/automation-actions';

const leadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  status: z.enum(['New', 'Contacted', 'Qualified', 'Lost', 'Won']),
  source: z.string().min(1, 'Source is required'),
  assignedTo: z.string().optional(),
  notes: z.string().optional(),
});

// Use Omit to exclude fields that will be generated automatically
type LeadFormData = Omit<Lead, 'id' | 'createdAt' | 'lastContacted' | 'brevoSyncStatus' | 'hubspotSyncStatus' | 'brevoContactId' | 'hubspotContactId' | 'brevoErrorMessage' | 'hubspotErrorMessage' >;

interface AddLeadDialogProps {
  onAddLead: (leadData: LeadFormData) => Promise<void>;
}

export default function AddLeadDialog({ onAddLead }: AddLeadDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const { appUser } = useAuth();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      status: 'New',
      source: '',
      assignedTo: appUser?.email || '', // Default to current user
      notes: '',
    },
  });

  const getResetValues = () => ({
    name: '',
    email: '',
    phone: '',
    status: 'New' as const,
    source: '',
    notes: '',
    assignedTo: appUser?.email || '',
  });

  const onSubmit: SubmitHandler<LeadFormData> = async (data) => {
    // Parent component now handles the logic and toast messages
    await onAddLead(data); 
    reset(getResetValues());
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) {
        reset(getResetValues()); // Reset form if dialog is closed
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="accent">
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Lead
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Add New Lead</DialogTitle>
          <DialogDescription>
            Fill in the details below to add a new lead. Data saved locally.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <Input id="name" {...field} className="col-span-3" />
              )}
            />
            {errors.name && <p className="col-span-3 col-start-2 text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">
              Email
            </Label>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <Input id="email" type="email" {...field} className="col-span-3" />
              )}
            />
            {errors.email && <p className="col-span-3 col-start-2 text-sm text-destructive">{errors.email.message}</p>}
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="phone" className="text-right">
              Phone
            </Label>
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <Input id="phone" {...field} className="col-span-3" placeholder="e.g., +919876543210" />
              )}
            />
             {errors.phone && <p className="col-span-3 col-start-2 text-sm text-destructive">{errors.phone.message}</p>}
             <p className="col-span-3 col-start-2 text-xs text-muted-foreground -mt-2">Include country code, e.g., +1 for US, +91 for India.</p>
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="status" className="text-right">
              Status
            </Label>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Contacted">Contacted</SelectItem>
                    <SelectItem value="Qualified">Qualified</SelectItem>
                    <SelectItem value="Lost">Lost</SelectItem>
                    <SelectItem value="Won">Won</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.status && <p className="col-span-3 col-start-2 text-sm text-destructive">{errors.status.message}</p>}
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="source" className="text-right">
              Source
            </Label>
            <Controller
              name="source"
              control={control}
              render={({ field }) => (
                <Input id="source" {...field} className="col-span-3" placeholder="e.g., Website, Referral" />
              )}
            />
             {errors.source && <p className="col-span-3 col-start-2 text-sm text-destructive">{errors.source.message}</p>}
          </div>
          
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="assignedTo" className="text-right">
              Assigned To
            </Label>
            <Controller
              name="assignedTo"
              control={control}
              render={({ field }) => (
                <Input id="assignedTo" {...field} className="col-span-3" placeholder="Defaults to current user" />
              )}
            />
          </div>

           <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="notes" className="text-right pt-2">
              Notes
            </Label>
            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <Textarea id="notes" {...field} className="col-span-3 min-h-[80px]" placeholder="Initial notes or comments..." />
              )}
            />
            {errors.notes && <p className="col-span-3 col-start-2 text-sm text-destructive">{errors.notes.message}</p>}
          </div>


        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => { reset(getResetValues()); setIsOpen(false); }}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Adding Lead...' : 'Add Lead'}
          </Button>
        </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

