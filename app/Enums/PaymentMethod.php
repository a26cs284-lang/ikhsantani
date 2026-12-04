<?php

namespace App\Enums;

enum PaymentMethod: string
{
    case Cash = 'cash';
    case Debt = 'debt';
    case Transfer = 'transfer';
}
