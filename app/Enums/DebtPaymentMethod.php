<?php

namespace App\Enums;

enum DebtPaymentMethod: string
{
    case Cash = 'cash';
    case Transfer = 'transfer';
}
