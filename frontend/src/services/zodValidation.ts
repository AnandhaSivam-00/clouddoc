import z from 'zod';

// Zod Field Validations
export const adminFormSchema = z.object({
  title: z.string().min(2, { message: "Title is required" }),
  firstName: z.string()
    .min(2, { message: "First name should be at least 2 characters" })
    .regex(/^[a-zA-Z\s]+$/, { message: 'First name have only the characters, no special cases & numbers' }),
  lastName: z.string()
    .min(1, { message: "Last name should be at least 1 character" })
    .regex(/^[a-zA-Z\s]+$/, { message: 'Last name have only the characters, no special cases & numbers' }),
  email: z.email({ message: "Please enter the valid email address" }),
  phoneNo: z.string()
    // .refine(val => !val || /^\+\d{1,3}/.test(val), { message: 'Include a country code e.g. +91' })
    .refine(val => !val || val.replace(/^\+\d{1,3}\s?/, '').replace(/\s/g, '').length === 10, {
      message: 'Phone number must be 10 digits'
    })
    .optional()
    .transform(val => val ? val.replace(/\s/g, '') : val),
  category: z.string().min(3, { message: "Category is required and contains atleast 3 characters" }),
  position: z.string()
    .optional()
    .refine(val => val === '' || (val && val.length >= 3), {
      message: 'Position atleast contains 3 characters'
    }),
  orgId: z.string().min(1, { message: "Organisation is required" }),
  role: z.string().optional()
});

export const userFormSchema = z.object({
  title: z.string().min(1, { message: 'Title is required' }),
  firstName: z.string()
    .min(2, { message: 'First name should be at least 2 characters' })
    .regex(/^[a-zA-Z\s]+$/, { message: 'First name have only the characters, no special cases & numbers' }),
  lastName: z.string()
    .min(1, { message: 'Last name should be at least 1 character' })
    .regex(/^[a-zA-Z\s]+$/, { message: 'Last name have only the characters, no special cases & numbers' }),
  email: z.email({ message: "Please enter the valid email address" }),
  phoneNo: z.string()
    // .refine(val => !val || /^\+\d{1,3}/.test(val), { message: 'Include a country code e.g. +91' })
    .refine(val => !val || val.replace(/^\+\d{1,3}\s?/, '').replace(/\s/g, '').length === 10, {
      message: 'Phone number must be 10 digits'
    })
    .optional()
    .transform(val => val ? val.replace(/\s/g, '') : val),
  category: z.string().min(3, { message: "Category is required and contains atleast 3 characters" }),
  position: z.string()
    .optional()
    .refine(val => val === '' || (val && val.length >= 3), {
      message: 'Position atleast contains 3 characters'
    }),
  orgId: z.string().min(1, { message: "Organisation is required" }),
  role: z.string().optional()
})

export const profileFormSchema = z.object({
  title: z.string().min(2, { message: "Title is required" }),
  firstName: z.string()
    .min(2, { message: "First name should be at least 2 characters" })
    .regex(/^[a-zA-Z\s]+$/, { message: 'First name have only the characters, no special cases & numbers' }),
  lastName: z.string()
    .min(1, { message: "Last name should be at least 1 character" })
    .regex(/^[a-zA-Z\s]+$/, { message: 'Last name have only the characters, no special cases & numbers' }),
  phoneNo: z.string()
    // .refine(val => !val || /^\+\d{1,3}/.test(val), { message: 'Include a country code e.g. +91' })
    .refine(val => !val || val.replace(/^\+\d{1,3}\s?/, '').replace(/\s/g, '').length === 10, {
      message: 'Phone number must be 10 digits'
    })
    .optional()
    .transform(val => val ? val.replace(/\s/g, '') : val)
});

// Extracting the types from the zod validation schemas
export type AdminFormDataType = z.infer<typeof adminFormSchema>
export type UserFormDataType = z.infer<typeof userFormSchema>
export type ProfileFormDataType = z.infer<typeof profileFormSchema>

// Form state interface
export interface FormState<T extends object> {
  errors?: { [key in keyof T]?: string };
  success?: boolean;
  message?: string;
  formData?: T;
}

// Function to extract field errors from zod validation errors
export const zodFieldErrors = <T extends object>(error: any, formData?: T) => {
  if(error instanceof z.ZodError) {
    const fieldErrors: { [key in keyof T]?: string } = {};

    error.issues.forEach((issue) => {
      if(issue.path[0]) {
        fieldErrors[issue.path[0] as keyof T] = issue.message;
      }
    });

    // Return errors along with form data to preserve input values
    const normalizedFormData = formData ? {
      ...formData,
      ...('phoneNo' in formData && {
        phoneNo: (formData as any).phoneNo
          ? (formData as any).phoneNo.replace(/\s/g, '').startsWith('+')
            ? (formData as any).phoneNo.replace(/\s/g, '')
            : `+${(formData as any).phoneNo.replace(/\s/g, '')}`
          : ''
      })
    } : formData;

    return { success: false, errors: fieldErrors, formData: normalizedFormData };
  }

  return { success: false, message: 'An unexpected error occurred.' }
}