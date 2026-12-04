<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('crop_advisories', function (Blueprint $table) {
            $table->id();
            $table->string('crop_name');
            $table->string('problem_name');
            $table->string('problem_type')->index();
            $table->text('symptoms');
            $table->text('preventive_advice');
            $table->timestamps();
        });

        Schema::create('crop_advisory_product', function (Blueprint $table) {
            $table->id();
            $table->foreignId('crop_advisory_id')->constrained('crop_advisories')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['crop_advisory_id', 'product_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('crop_advisory_product');
        Schema::dropIfExists('crop_advisories');
    }
};
