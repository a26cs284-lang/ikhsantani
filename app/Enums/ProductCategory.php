<?php

namespace App\Enums;

enum ProductCategory: string
{
    case Fungisida = 'Fungisida';
    case Insektisida = 'Insektisida';
    case Herbisida = 'Herbisida';
    case PupukKimiaNpk = 'Pupuk Kimia / NPK';
    case PupukOrganikHayati = 'Pupuk Organik & Hayati';
    case ZptPerekat = 'ZPT & Perekat';
}
