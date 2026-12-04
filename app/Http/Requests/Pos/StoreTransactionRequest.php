<?php

namespace App\Http\Requests\Pos;

use App\Enums\PaymentMethod;
use App\Models\Product;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'customer_village' => ['nullable', 'string', 'max:255'],
            'payment_method' => ['required', 'string', Rule::enum(PaymentMethod::class)],
            'amount_paid' => ['required', 'integer', 'min:0'],
            'due_date' => ['nullable', 'date'],
            'crop_type' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => [
                'required',
                'integer',
                Rule::exists(Product::class, 'id')->withoutTrashed(),
            ],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ];
    }
}
