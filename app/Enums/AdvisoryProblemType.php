<?php

namespace App\Enums;

enum AdvisoryProblemType: string
{
    case Hama = 'Hama';
    case PenyakitJamur = 'Penyakit Jamur';
    case DefisiensiHara = 'Defisiensi Hara';
    case Gulma = 'Gulma';
}
