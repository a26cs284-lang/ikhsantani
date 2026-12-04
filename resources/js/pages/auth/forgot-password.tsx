import { Form, Head } from '@inertiajs/react';
import { ArrowRight, LoaderCircle, Mail } from 'lucide-react';
import InputError from '@/components/input-error';
import { luxuryStyles } from '@/components/luxury-ui';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Forgot password" />

            {status && (
                <div
                    role="status"
                    className="mb-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-center text-xs font-medium text-emerald-800 sm:text-sm dark:border-emerald-400/25 dark:text-emerald-200"
                >
                    {status}
                </div>
            )}

            <div className="space-y-5">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <div className="grid gap-4">
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-[13px] font-medium text-[#2A322E] dark:text-[#DFDBD0]"
                                >
                                    Email address
                                </Label>
                                <div className="group relative">
                                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#878E89] transition-colors group-focus-within:text-[#0F3327] dark:text-[#78817B] dark:group-focus-within:text-[#D4B26E]">
                                        <Mail className="size-4" />
                                    </span>
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        autoComplete="off"
                                        autoFocus
                                        placeholder="email@ikhsantani.id"
                                        className={`pl-10 ${luxuryStyles.authInput}`}
                                    />
                                </div>

                                <InputError message={errors.email} />
                            </div>

                            <Button
                                className={`${luxuryStyles.primaryBtn} group h-10 w-full cursor-pointer text-sm`}
                                disabled={processing}
                                data-test="email-password-reset-link-button"
                            >
                                {processing ? (
                                    <>
                                        <LoaderCircle className="size-4 animate-spin" />
                                        <span>Sending reset link...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Email password reset link</span>
                                        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                    </>
                                )}
                            </Button>
                        </div>
                    )}
                </Form>

                <div className="space-x-1 text-center text-xs text-[#626A65] sm:text-sm dark:text-[#9BA9A2]">
                    <span>Or, return to</span>
                    <TextLink
                        href={login()}
                        className="font-medium text-[#6C562C] no-underline hover:underline dark:text-[#D4B26E]"
                    >
                        log in
                    </TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Forgot password',
    description: 'Enter your email to receive a password reset link',
};
