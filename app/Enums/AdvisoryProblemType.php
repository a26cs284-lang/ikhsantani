<?php

namespace App\Enums;

enum AdvisoryProblemType: string
{
    case Hama = 'Hama';
    case PenyakitJamur = 'Penyakit Jamur';
    case PenyakitBakteri = 'Penyakit Bakteri';
    case PenyakitVirus = 'Penyakit Virus';
    case Nematoda = 'Nematoda';
    case DefisiensiHara = 'Defisiensi Hara';
    case Gulma = 'Gulma';
}
