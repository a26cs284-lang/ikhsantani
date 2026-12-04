import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { luxuryStyles } from '@/components/luxury-ui';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function DeleteUser() {
    const passwordInput = useRef<HTMLInputElement>(null);

    return (
        <div className="space-y-6 border-t border-[#EFEAE0] pt-8 dark:border-white/10">
            <Heading
                variant="small"
                title="Hapus Akun"
                description="Menghapus akun pengelola ini secara permanen dari sistem"
            />
            <div className="space-y-4 rounded-xl border border-rose-500/20 bg-rose-500/8 p-4 dark:border-rose-400/20 dark:bg-rose-500/10">
                <div className="relative space-y-0.5 text-rose-700 dark:text-rose-200">
                    <p className="text-sm font-semibold">Peringatan</p>
                    <p className="text-xs sm:text-sm">
                        Harap berhati-hati, akun yang sudah dihapus tidak dapat
                        dikembalikan lagi.
                    </p>
                </div>

                <Dialog>
                    <DialogTrigger asChild>
                        <Button
                            variant="destructive"
                            data-test="delete-user-button"
                            className="rounded-xl"
                        >
                            Hapus Akun
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#C8A96A]/25 bg-white/98 dark:border-white/12 dark:bg-[#111715]">
                        <DialogTitle>
                            Yakin ingin menghapus akun ini?
                        </DialogTitle>
                        <DialogDescription>
                            Setelah akun dihapus, akses login untuk akun ini
                            akan hilang secara permanen. Masukkan kata sandi
                            Anda untuk mengonfirmasi penghapusan akun.
                        </DialogDescription>

                        <Form
                            {...ProfileController.destroy.form()}
                            options={{
                                preserveScroll: true,
                            }}
                            onError={() => passwordInput.current?.focus()}
                            resetOnSuccess
                            className="space-y-6"
                        >
                            {({ resetAndClearErrors, processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="password"
                                            className="sr-only"
                                        >
                                            Kata Sandi
                                        </Label>

                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            ref={passwordInput}
                                            placeholder="Masukkan kata sandi Anda"
                                            autoComplete="current-password"
                                            className={luxuryStyles.authInput}
                                        />

                                        <InputError message={errors.password} />
                                    </div>

                                    <DialogFooter className="gap-2">
                                        <DialogClose asChild>
                                            <Button
                                                variant="secondary"
                                                onClick={() =>
                                                    resetAndClearErrors()
                                                }
                                                className="rounded-xl"
                                            >
                                                Batal
                                            </Button>
                                        </DialogClose>

                                        <Button
                                            variant="destructive"
                                            disabled={processing}
                                            asChild
                                            className="rounded-xl"
                                        >
                                            <button
                                                type="submit"
                                                data-test="confirm-delete-user-button"
                                            >
                                                Hapus Akun
                                            </button>
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
