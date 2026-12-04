<?php

namespace App\Http\Controllers;

use App\Models\CropAdvisory;
use App\Support\StorePresenter;
use Inertia\Inertia;
use Inertia\Response;

class AdvisoryController extends Controller
{
    public function index(): Response
    {
        $advisories = CropAdvisory::query()
            ->with('recommendedProducts')
            ->orderBy('id')
            ->get();

        $cropOptions = $advisories
            ->pluck('crop_name')
            ->unique()
            ->values()
            ->all();

        return Inertia::render('advisories/index', [
            'advisories' => $advisories
                ->map(fn (CropAdvisory $advisory): array => StorePresenter::advisory($advisory))
                ->values()
                ->all(),
            'cropOptions' => $cropOptions,
        ]);
    }
}
