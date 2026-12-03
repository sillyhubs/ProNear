import { authClient } from "@/lib/auth-client"
import type { LoginFormValues, SignupFormValues } from "@/lib/validations/auth"

type SignUpBody = Parameters<typeof authClient.signUp.email>[0]

export function signUpWithEmail(values: SignupFormValues) {
  return new Promise<void>((resolve, reject) => {
    authClient.signUp.email(
      {
        email: values.email,
        password: values.password,
        name: values.name,
        accountType: values.accountType,
      } as SignUpBody,
      {
        onSuccess: () => resolve(),
        onError: (ctx) => {
          const message = ctx.error.message ?? "Could not create account"
          reject(new Error(message))
        },
      }
    )
  })
}

export function signInWithEmail(values: LoginFormValues) {
  return new Promise<void>((resolve, reject) => {
    authClient.signIn.email(
      { email: values.email, password: values.password },
      {
        onSuccess: () => resolve(),
        onError: (ctx) => {
          const message = ctx.error.message ?? "Could not sign in"
          reject(new Error(message))
        },
      }
    )
  })
}
