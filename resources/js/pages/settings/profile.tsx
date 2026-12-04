import { Form, Head, usePage } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { luxuryStyles } from '@/components/luxury-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="Pengaturan Profil" />

            <h1 className="sr-only">Pengaturan Profil</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profil Pengelola Toko"
                    description="Perbarui nama pengguna dan alamat email akun toko Anda"
                />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="name"
                                    className="text-[13px] font-medium text-[#2A322E] dark:text-[#DFDBD0]"
                                >
                                    Nama Lengkap
                                </Label>

                                <Input
                                    id="name"
                                    className={luxuryStyles.authInput}
                                    defaultValue={auth.user.name}
                                    name="name"
                                    required
                                    autoComplete="name"
                                    placeholder="Nama pemilik / kasir toko"
                                />

                                <InputError
                                    className="mt-1"
                                    message={errors.name}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-[13px] font-medium text-[#2A322E] dark:text-[#DFDBD0]"
                                >
                                    Alamat Email
                                </Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className={luxuryStyles.authInput}
                                    defaultValue={auth.user.email}
                                    name="email"
                                    required
                                    autoComplete="username"
                                    placeholder="email@ikhsantani.id"
                                />

                                <InputError
                                    className="mt-1"
                                    message={errors.email}
                                />
                            </div>

                            <div className="flex items-center gap-4 pt-1">
                                <Button
                                    disabled={processing}
                                    data-test="update-profile-button"
                                    className={`${luxuryStyles.primaryBtn} h-10 px-5 text-sm`}
                                >
                                    Simpan Perubahan
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Pengaturan Profil',
            href: edit(),
        },
    ],
};
