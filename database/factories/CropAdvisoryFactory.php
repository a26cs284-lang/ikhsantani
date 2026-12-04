<?php

namespace Database\Factories;

use App\Enums\AdvisoryProblemType;
use App\Models\CropAdvisory;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CropAdvisory>
 */
class CropAdvisoryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $problemTypes = array_map(
            fn (AdvisoryProblemType $type): string => $type->value,
            AdvisoryProblemType::cases(),
        );

        return [
            'crop_name' => fake()->randomElement(['Cabai Merah', 'Kentang', 'Tomat', 'Kubis / Kol']),
            'problem_name' => fake()->words(4, true),
            'problem_type' => fake()->randomElement($problemTypes),
            'symptoms' => fake()->paragraph(),
            'preventive_advice' => fake()->paragraph(),
            'source_name' => null,
            'source_url' => null,
        ];
    }
}
