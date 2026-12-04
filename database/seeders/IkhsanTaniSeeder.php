<?php

namespace Database\Seeders;

use App\Enums\AdvisoryProblemType;
use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Enums\ProductCategory;
use App\Models\CropAdvisory;
use App\Models\Debt;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Seeder;

class IkhsanTaniSeeder extends Seeder
{
    /**
     * Seed data awal Toko Obat Tanaman Ikhsan Tani sesuai dokumen & prototype.
     */
    public function run(): void
    {
        $owner = User::query()->where('email', 'usmannasution141@gmail.com')->first()
            ?? User::query()->first();

        StoreSetting::query()->updateOrCreate(
            ['phone' => '085860274675'],
            [
                'name' => 'Toko Obat Tanaman Ikhsan Tani',
                'owner_name' => 'Bapak Usman Nasution',
                'email' => 'Usmannasution141@gmail.com',
                'address' => 'Kp. Cihideung Sasak, Desa Simpang, Kec. Cikajang, Kab. Garut, Jawa Barat',
                'business_hours' => 'Senin - Minggu: 06.30 - 17.30 WIB (Buka Setiap Hari untuk Melayani Petani)',
            ],
        );

        /** @var array<int, array<string, mixed>> $productRows */
        $productRows = [
            [
                'sku' => 'FNG-ANT-500',
                'name' => 'Antracol 70 WP',
                'category' => ProductCategory::Fungisida,
                'unit' => 'Bungkus 500 gr',
                'cost_price' => 42000,
                'selling_price' => 48000,
                'stock' => 24,
                'min_stock' => 10,
                'active_ingredient' => 'Propineb 70%',
                'target_pests' => 'Bercak daun, Busuk daun (Phytophthora), Antraknosa pada Tomat, Cabai, Kentang',
                'last_updated_at' => '2026-10-25',
            ],
            [
                'sku' => 'FNG-DTH-1000',
                'name' => 'Dithane M-45 80 WP',
                'category' => ProductCategory::Fungisida,
                'unit' => 'Bungkus 1 kg',
                'cost_price' => 95000,
                'selling_price' => 110000,
                'stock' => 14,
                'min_stock' => 8,
                'active_ingredient' => 'Mankozeb 80%',
                'target_pests' => 'Busuk daun kentang, cacar daun kol, busuk buah cabai',
                'last_updated_at' => '2026-10-24',
            ],
            [
                'sku' => 'FNG-AMI-100',
                'name' => 'Amistartop 325 SC',
                'category' => ProductCategory::Fungisida,
                'unit' => 'Botol 100 ml',
                'cost_price' => 78000,
                'selling_price' => 88000,
                'stock' => 6,
                'min_stock' => 10,
                'active_ingredient' => 'Azoksistrobin 200 g/l + Difenokonazol 125 g/l',
                'target_pests' => 'Patek cabai, hawar daun, bercak ungu bawang, jamur bulai',
                'last_updated_at' => '2026-10-26',
            ],
            [
                'sku' => 'FNG-NAT-50',
                'name' => 'Nativo 75 WG',
                'category' => ProductCategory::Fungisida,
                'unit' => 'Sachet 50 gr',
                'cost_price' => 38000,
                'selling_price' => 44000,
                'stock' => 18,
                'min_stock' => 10,
                'active_ingredient' => 'Tebukonazol 50% + Trifloksisrobin 25%',
                'target_pests' => 'Embun tepung, busuk batang basah, antraknosa pada cabai & tomat',
                'last_updated_at' => '2026-10-22',
            ],
            [
                'sku' => 'INS-PRV-100',
                'name' => 'Prevathon 50 SC',
                'category' => ProductCategory::Insektisida,
                'unit' => 'Botol 100 ml',
                'cost_price' => 58000,
                'selling_price' => 66000,
                'stock' => 15,
                'min_stock' => 8,
                'active_ingredient' => 'Klorantraniliprol 50 g/l',
                'target_pests' => 'Ulat grayak (Spodoptera), penggerek batang, ulat krop kubis/kol',
                'last_updated_at' => '2026-10-25',
            ],
            [
                'sku' => 'INS-CUR-100',
                'name' => 'Curacron 500 EC',
                'category' => ProductCategory::Insektisida,
                'unit' => 'Botol 100 ml',
                'cost_price' => 44000,
                'selling_price' => 51000,
                'stock' => 4,
                'min_stock' => 8,
                'active_ingredient' => 'Profenofos 500 g/l',
                'target_pests' => 'Kutu daun (Aphids), thrips, lalat buah, ulat grayak',
                'last_updated_at' => '2026-10-26',
            ],
            [
                'sku' => 'INS-RGT-100',
                'name' => 'Regent 50 SC Merah',
                'category' => ProductCategory::Insektisida,
                'unit' => 'Botol 100 ml',
                'cost_price' => 48000,
                'selling_price' => 55000,
                'stock' => 20,
                'min_stock' => 10,
                'active_ingredient' => 'Fipronil 50 g/l',
                'target_pests' => 'Wereng coklat, rayap tanah, kutu kebul cabai, orong-orong',
                'last_updated_at' => '2026-10-20',
            ],
            [
                'sku' => 'INS-DEC-50',
                'name' => 'Decis 25 EC',
                'category' => ProductCategory::Insektisida,
                'unit' => 'Botol 50 ml',
                'cost_price' => 22000,
                'selling_price' => 26000,
                'stock' => 22,
                'min_stock' => 12,
                'active_ingredient' => 'Deltametrin 25 g/l',
                'target_pests' => 'Ulat perusak daun kubis (Plutella), lalat bibit',
                'last_updated_at' => '2026-10-21',
            ],
            [
                'sku' => 'HRB-GRX-1000',
                'name' => 'Gramoxone 276 SL',
                'category' => ProductCategory::Herbisida,
                'unit' => 'Botol 1 Liter',
                'cost_price' => 72000,
                'selling_price' => 82000,
                'stock' => 9,
                'min_stock' => 6,
                'active_ingredient' => 'Parakuat Diklorida 276 g/l (Kontak)',
                'target_pests' => 'Gulma rumput liar berdaun sempit & lebar di parit dan pematang sawah',
                'last_updated_at' => '2026-10-18',
            ],
            [
                'sku' => 'HRB-RND-1000',
                'name' => 'Roundup 486 SL',
                'category' => ProductCategory::Herbisida,
                'unit' => 'Botol 1 Liter',
                'cost_price' => 86000,
                'selling_price' => 97000,
                'stock' => 11,
                'min_stock' => 6,
                'active_ingredient' => 'Glifosat 486 g/l (Sistemik)',
                'target_pests' => 'Alang-alang, teki, gulma keras hingga ke perakaran',
                'last_updated_at' => '2026-10-19',
            ],
            [
                'sku' => 'PPK-MUT-50K',
                'name' => 'Pupuk NPK Mutiara 16-16-16 (Asli YARA)',
                'category' => ProductCategory::PupukKimiaNpk,
                'unit' => 'Zak 50 kg',
                'cost_price' => 760000,
                'selling_price' => 810000,
                'stock' => 7,
                'min_stock' => 5,
                'active_ingredient' => 'Nitrogen 16% + Fosfat 16% + Kalium 16%',
                'target_pests' => 'Pertumbuhan vegetatif dan generatif tanaman kentang, kol, cabai, tomat',
                'last_updated_at' => '2026-10-25',
            ],
            [
                'sku' => 'PPK-MUT-1K',
                'name' => 'NPK Mutiara 16-16-16 Repack',
                'category' => ProductCategory::PupukKimiaNpk,
                'unit' => 'Kemasan 1 kg',
                'cost_price' => 17500,
                'selling_price' => 20000,
                'stock' => 35,
                'min_stock' => 15,
                'active_ingredient' => 'N 16% P 16% K 16%',
                'target_pests' => 'Pupuk susulan skala bedengan sayuran',
                'last_updated_at' => '2026-10-26',
            ],
            [
                'sku' => 'PPK-URE-50K',
                'name' => 'Pupuk Urea Petrokimia Non-Subsidi',
                'category' => ProductCategory::PupukKimiaNpk,
                'unit' => 'Zak 50 kg',
                'cost_price' => 380000,
                'selling_price' => 415000,
                'stock' => 3,
                'min_stock' => 6,
                'active_ingredient' => 'Nitrogen 46%',
                'target_pests' => 'Penyubur daun dan percepatan tunas awal tanaman sayur',
                'last_updated_at' => '2026-10-23',
            ],
            [
                'sku' => 'PPK-KCL-50K',
                'name' => 'Pupuk KCL Mahkota Asli Kanada',
                'category' => ProductCategory::PupukKimiaNpk,
                'unit' => 'Zak 50 kg',
                'cost_price' => 470000,
                'selling_price' => 510000,
                'stock' => 5,
                'min_stock' => 4,
                'active_ingredient' => 'Kalium K2O 60%',
                'target_pests' => 'Pembesaran umbi kentang, ketahanan cabai dari rontok bunga',
                'last_updated_at' => '2026-10-24',
            ],
            [
                'sku' => 'PPK-GAN-D',
                'name' => 'Gandasil D (Daun)',
                'category' => ProductCategory::PupukOrganikHayati,
                'unit' => 'Bungkus 500 gr',
                'cost_price' => 28000,
                'selling_price' => 33000,
                'stock' => 28,
                'min_stock' => 10,
                'active_ingredient' => 'N: 20%, P: 15%, K: 15% + Magnesium & Trace Elements',
                'target_pests' => 'Merangsang pembentukan tunas baru & hijau daun sayuran',
                'last_updated_at' => '2026-10-25',
            ],
            [
                'sku' => 'PPK-GAN-B',
                'name' => 'Gandasil B (Buah & Umbi)',
                'category' => ProductCategory::PupukOrganikHayati,
                'unit' => 'Bungkus 500 gr',
                'cost_price' => 29000,
                'selling_price' => 34000,
                'stock' => 19,
                'min_stock' => 10,
                'active_ingredient' => 'N: 6%, P: 20%, K: 30% + Unsur Mikro Lengkap',
                'target_pests' => 'Mencegah rontok bunga & memaksimalkan bobot kentang/tomat',
                'last_updated_at' => '2026-10-25',
            ],
            [
                'sku' => 'ZPT-ATN-100',
                'name' => 'ZPT Atonik 6.0 L',
                'category' => ProductCategory::ZptPerekat,
                'unit' => 'Botol 100 ml',
                'cost_price' => 24000,
                'selling_price' => 28000,
                'stock' => 25,
                'min_stock' => 10,
                'active_ingredient' => 'Natrium orto-nitrofenol + Natrium para-nitrofenol',
                'target_pests' => 'Pemulihan tanaman stres pasca cuaca buruk / semprot hama',
                'last_updated_at' => '2026-10-22',
            ],
            [
                'sku' => 'ZPT-AGR-500',
                'name' => 'Agristick 400 L (Perekat Perata Pembasah)',
                'category' => ProductCategory::ZptPerekat,
                'unit' => 'Botol 500 ml',
                'cost_price' => 25000,
                'selling_price' => 30000,
                'stock' => 16,
                'min_stock' => 8,
                'active_ingredient' => 'Alkilbenzensulfonat & Etilen Oksida',
                'target_pests' => 'Mencegah obat luntur kena hujan pada daun kol dan cabai yang berlilin',
                'last_updated_at' => '2026-10-20',
            ],
        ];

        /** @var array<string, Product> $productsBySku */
        $productsBySku = [];
        foreach ($productRows as $row) {
            /** @var string $sku */
            $sku = $row['sku'];
            $category = $row['category'];
            $row['category'] = $category instanceof ProductCategory ? $category->value : $category;

            $productsBySku[$sku] = Product::query()->updateOrCreate(
                ['sku' => $sku],
                [
                    ...$row,
                    'is_cost_price_estimated' => true,
                ],
            );
        }

        $this->seedTransactions($productsBySku, $owner);
        $this->seedDebts($owner);
        $this->seedAdvisories($productsBySku);
    }

    /**
     * @param  array<string, Product>  $productsBySku
     */
    private function seedTransactions(array $productsBySku, ?User $owner): void
    {
        $transactionsData = [
            [
                'invoice_number' => 'IKT-20261026-001',
                'transaction_date' => '2026-10-26 08:35:00',
                'customer_name' => 'Pak Dadan Somantri',
                'customer_phone' => '081394112233',
                'customer_village' => 'Kp. Cihideung Sasak',
                'total_amount' => 126000,
                'payment_method' => PaymentMethod::Cash,
                'amount_paid' => 150000,
                'debt_amount' => 0,
                'due_date' => null,
                'notes' => 'Untuk semprot tanaman tomat musim hujan',
                'cashier_name' => 'Bapak Usman Nasution',
                'items' => [
                    [
                        'sku' => 'FNG-ANT-500',
                        'product_name' => 'Antracol 70 WP',
                        'quantity' => 2,
                        'unit_price' => 48000,
                        'cost_price' => 42000,
                        'subtotal' => 96000,
                    ],
                    [
                        'sku' => 'ZPT-AGR-500',
                        'product_name' => 'Agristick 400 L',
                        'quantity' => 1,
                        'unit_price' => 30000,
                        'cost_price' => 25000,
                        'subtotal' => 30000,
                    ],
                ],
            ],
            [
                'invoice_number' => 'IKT-20261026-002',
                'transaction_date' => '2026-10-26 10:15:00',
                'customer_name' => 'Pak Asep Sunarya',
                'customer_phone' => '085721998811',
                'customer_village' => 'Desa Simpang Cikajang',
                'total_amount' => 942000,
                'payment_method' => PaymentMethod::Debt,
                'amount_paid' => 300000,
                'debt_amount' => 642000,
                'due_date' => '2026-11-20',
                'notes' => 'Bon tempo - janji lunasi setelah panen kentang petak 3',
                'cashier_name' => 'Bapak Usman Nasution',
                'items' => [
                    [
                        'sku' => 'PPK-MUT-50K',
                        'product_name' => 'Pupuk NPK Mutiara 16-16-16 (Zak 50kg)',
                        'quantity' => 1,
                        'unit_price' => 810000,
                        'cost_price' => 760000,
                        'subtotal' => 810000,
                    ],
                    [
                        'sku' => 'INS-PRV-100',
                        'product_name' => 'Prevathon 50 SC',
                        'quantity' => 2,
                        'unit_price' => 66000,
                        'cost_price' => 58000,
                        'subtotal' => 132000,
                    ],
                ],
            ],
            [
                'invoice_number' => 'IKT-20261026-003',
                'transaction_date' => '2026-10-26 13:40:00',
                'customer_name' => 'Ibu Hj. Elis',
                'customer_phone' => '082122334455',
                'customer_village' => 'Kp. Pasir Muncang',
                'total_amount' => 113000,
                'payment_method' => PaymentMethod::Cash,
                'amount_paid' => 120000,
                'debt_amount' => 0,
                'due_date' => null,
                'notes' => 'Sayuran bedengan cabai rawit',
                'cashier_name' => 'Bapak Usman Nasution',
                'items' => [
                    [
                        'sku' => 'PPK-MUT-1K',
                        'product_name' => 'NPK Mutiara 16-16-16 Repack',
                        'quantity' => 4,
                        'unit_price' => 20000,
                        'cost_price' => 17500,
                        'subtotal' => 80000,
                    ],
                    [
                        'sku' => 'PPK-GAN-D',
                        'product_name' => 'Gandasil D (Daun)',
                        'quantity' => 1,
                        'unit_price' => 33000,
                        'cost_price' => 28000,
                        'subtotal' => 33000,
                    ],
                ],
            ],
        ];

        foreach ($transactionsData as $trxData) {
            $items = $trxData['items'];
            unset($trxData['items']);

            $transaction = Transaction::query()->updateOrCreate(
                ['invoice_number' => $trxData['invoice_number']],
                [
                    ...$trxData,
                    'user_id' => $owner?->id,
                ],
            );

            if ($transaction->items()->count() === 0) {
                foreach ($items as $item) {
                    $product = $productsBySku[$item['sku']];
                    $transaction->items()->create([
                        'product_id' => $product->id,
                        'product_sku' => $product->sku,
                        'product_name' => $item['product_name'],
                        'category' => $product->category,
                        'unit' => $product->unit,
                        'unit_price' => $item['unit_price'],
                        'cost_price' => $item['cost_price'],
                        'is_cost_price_estimated' => true,
                        'quantity' => $item['quantity'],
                        'subtotal' => $item['subtotal'],
                    ]);
                }
            }
        }
    }

    private function seedDebts(?User $owner): void
    {
        $trx102 = Transaction::query()->where('invoice_number', 'IKT-20261026-002')->first();

        $debtsData = [
            [
                'transaction_id' => $trx102?->id,
                'invoice_number' => 'IKT-20261026-002',
                'debt_date' => '2026-10-26',
                'customer_name' => 'Pak Asep Sunarya',
                'customer_phone' => '085721998811',
                'customer_village' => 'Desa Simpang, Cikajang',
                'crop_type' => 'Petani Kentang Cikajang (Petak 3)',
                'total_amount' => 942000,
                'paid_amount' => 300000,
                'remaining_amount' => 642000,
                'due_date' => '2026-11-20',
                'status' => DebtStatus::Partial,
                'notes' => 'Janji pelunasan saat panen kentang minggu ke-3 November',
                'payments' => [
                    [
                        'payment_date' => '2026-10-26',
                        'amount' => 300000,
                        'payment_method' => DebtPaymentMethod::Cash,
                        'note' => 'Uang muka saat ambil pupuk & Prevathon',
                    ],
                ],
            ],
            [
                'transaction_id' => null,
                'invoice_number' => 'IKT-20261019-004',
                'debt_date' => '2026-10-19',
                'customer_name' => 'Mang Ujang Ruhimat',
                'customer_phone' => '081288776655',
                'customer_village' => 'Kp. Cihideung Sasak',
                'crop_type' => 'Petani Kubis / Kol Segar',
                'total_amount' => 480000,
                'paid_amount' => 0,
                'remaining_amount' => 480000,
                'due_date' => '2026-11-05',
                'status' => DebtStatus::Unpaid,
                'notes' => 'Ambil obat ulat Decis & pupuk daun Gandasil D',
                'payments' => [],
            ],
            [
                'transaction_id' => null,
                'invoice_number' => 'IKT-20261012-001',
                'debt_date' => '2026-10-12',
                'customer_name' => 'Bapak Didin Wahyudin',
                'customer_phone' => '087812345678',
                'customer_village' => 'Kp. Barusuda, Cikajang',
                'crop_type' => 'Petani Cabai Merah Keriting',
                'total_amount' => 650000,
                'paid_amount' => 650000,
                'remaining_amount' => 0,
                'due_date' => '2026-10-25',
                'status' => DebtStatus::Paid,
                'notes' => 'Lunas tepat waktu',
                'payments' => [
                    [
                        'payment_date' => '2026-10-24',
                        'amount' => 650000,
                        'payment_method' => DebtPaymentMethod::Cash,
                        'note' => 'Sudah lunas tunai di toko setelah timbang cabai',
                    ],
                ],
            ],
        ];

        foreach ($debtsData as $debtData) {
            $payments = $debtData['payments'];
            unset($debtData['payments']);

            $debt = Debt::query()->updateOrCreate(
                ['invoice_number' => $debtData['invoice_number']],
                $debtData,
            );

            if ($debt->payments()->count() === 0) {
                foreach ($payments as $payment) {
                    $debt->payments()->create([
                        ...$payment,
                        'recorded_by' => $owner?->id,
                    ]);
                }
            }
        }
    }

    /**
     * @param  array<string, Product>  $productsBySku
     */
    private function seedAdvisories(array $productsBySku): void
    {
        $advisoriesData = [
            [
                'crop_name' => 'Tomat & Kentang',
                'problem_name' => 'Busuk Daun & Batang (Phytophthora infestans)',
                'problem_type' => AdvisoryProblemType::PenyakitJamur,
                'symptoms' => 'Bercak basah kehitaman di ujung daun, cepat meluas saat cuaca lembap atau kabut tebal di dataran tinggi Cikajang. Batang menghitam dan rapuh.',
                'preventive_advice' => 'Semprot preventif Antracol 70WP atau Dithane M-45 secara berselang seling. Tambahkan Agristick sebagai perekat agar tidak larut air hujan lebat.',
                'recommended_skus' => ['FNG-ANT-500', 'FNG-DTH-1000', 'FNG-NAT-50'],
            ],
            [
                'crop_name' => 'Cabai Merah & Rawit',
                'problem_name' => 'Patek / Antraknosa (Colletotrichum)',
                'problem_type' => AdvisoryProblemType::PenyakitJamur,
                'symptoms' => 'Bercak cekung coklat kehitaman pada buah cabai berbentuk melingkar menyerupai cincin, buah busuk mengering dan rontok sebelum matang.',
                'preventive_advice' => 'Pertimbangkan fungisida berbahan aktif Azoksistrobin/Difenokonazol (Amistartop 325 SC) atau Nativo 75 WG saat mulai keluar pentil buah sesuai aturan kemasan, serta kurangi pupuk berkandungan nitrogen berlebih.',
                'recommended_skus' => ['FNG-AMI-100', 'FNG-NAT-50'],
            ],
            [
                'crop_name' => 'Kubis / Kol & Brokoli',
                'problem_name' => 'Ulat Daun & Krop (Plutella xylostella & Spodoptera)',
                'problem_type' => AdvisoryProblemType::Hama,
                'symptoms' => 'Daun kubis berlubang-lubang transparan hingga tersisa tulang daun, kotoran ulat menumpuk di sela krop kubis.',
                'preventive_advice' => 'Semprot Prevathon 50SC pada sore hari saat ulat mulai aktif keluar. Diselingi Decis 25EC jika populasi ulat masih muda.',
                'recommended_skus' => ['INS-PRV-100', 'INS-DEC-50'],
            ],
            [
                'crop_name' => 'Cabai & Tomat',
                'problem_name' => 'Kutu Kebul & Thrips (Vektor Keriting Bule)',
                'problem_type' => AdvisoryProblemType::Hama,
                'symptoms' => 'Pucuk daun mengeriting ke atas, daun menguning berbintik, ada serangga putih kecil beterbangan di balik daun saat tanaman digoyang.',
                'preventive_advice' => 'Semprotkan Curacron 500EC atau Regent 50SC mengarah ke bagian bawah permukaan daun. Lakukan penyemprotan pagi hari pukul 06.00 - 08.30.',
                'recommended_skus' => ['INS-CUR-100', 'INS-RGT-100'],
            ],
            [
                'crop_name' => 'Kentang',
                'problem_name' => 'Pemadatan & Pengisian Umbi Maksimal',
                'problem_type' => AdvisoryProblemType::DefisiensiHara,
                'symptoms' => 'Pertumbuhan daun subur tapi umbi kentang kecil-kecil dan mudah busuk saat disimpan.',
                'preventive_advice' => 'Aplikasi pupuk KCL Mahkota pada usia 45-60 hari setelah tanam dan semprotkan pupuk daun Gandasil B setiap minggu untuk suplai Kalium tinggi.',
                'recommended_skus' => ['PPK-KCL-50K', 'PPK-GAN-B'],
            ],
        ];

        foreach ($advisoriesData as $advisoryData) {
            $skus = $advisoryData['recommended_skus'];
            unset($advisoryData['recommended_skus']);

            $problemType = $advisoryData['problem_type'];
            $advisoryData['problem_type'] = $problemType instanceof AdvisoryProblemType ? $problemType->value : $problemType;

            $advisory = CropAdvisory::query()->updateOrCreate(
                [
                    'crop_name' => $advisoryData['crop_name'],
                    'problem_name' => $advisoryData['problem_name'],
                ],
                $advisoryData,
            );

            $syncPayload = [];
            foreach ($skus as $index => $sku) {
                $syncPayload[$productsBySku[$sku]->id] = ['sort_order' => $index];
            }

            $advisory->recommendedProducts()->sync($syncPayload);
        }
    }
}
