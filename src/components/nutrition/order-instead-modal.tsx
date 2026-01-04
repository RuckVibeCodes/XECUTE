'use client';

import { useState } from 'react';
import { X, MapPin, Search, Loader2, Sparkles, Store } from 'lucide-react';
import { getRestaurantSuggestions } from '@/lib/actions/nutrition';
import { RestaurantSuggestionCard } from './restaurant-suggestion-card';
import type { RestaurantRecommendations } from '@/lib/api/restaurant-ai';
import type { MealType } from '@/lib/types';

interface OrderInsteadModalProps {
  date: string;
  onClose: () => void;
}

// Determine meal type based on current time
function getCurrentMealType(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

// Popular restaurant suggestions for quick selection
const POPULAR_RESTAURANTS = [
  'Chipotle',
  'Chick-fil-A',
  "McDonald's",
  'Subway',
  "Wendy's",
  'Starbucks',
  'Taco Bell',
  'Panera',
  '7-Eleven',
  'Wawa',
];

export function OrderInsteadModal({ date, onClose }: OrderInsteadModalProps) {
  const [restaurantName, setRestaurantName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<RestaurantRecommendations | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addedCount, setAddedCount] = useState(0);

  const mealType = getCurrentMealType();

  const handleSearch = async (name?: string) => {
    const searchName = name || restaurantName.trim();
    if (!searchName) return;

    setIsLoading(true);
    setError(null);
    setResults(null);
    setAddedCount(0);

    if (name) {
      setRestaurantName(name);
    }

    try {
      const recommendations = await getRestaurantSuggestions(searchName, date);
      if (recommendations) {
        setResults(recommendations);
      } else {
        setError('Could not get recommendations. Please try again.');
      }
    } catch (err) {
      console.error('Error:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleItemAdded = () => {
    setAddedCount((prev) => prev + 1);
  };

  // Show success state after adding items
  const showSuccess = addedCount > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-zinc-900 sm:rounded-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 p-4 shrink-0">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-500/20 p-1.5">
              <MapPin className="h-4 w-4 text-emerald-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Order This Instead</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Search Input */}
          <div>
            <label className="block text-sm text-zinc-400 mb-2">
              Where are you eating?
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g., Chipotle, 7-Eleven, Panera..."
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 py-3 pl-10 pr-4 text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Select */}
          {!results && !isLoading && (
            <div>
              <p className="text-xs text-zinc-500 mb-2">Popular</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_RESTAURANTS.map((name) => (
                  <button
                    key={name}
                    onClick={() => handleSearch(name)}
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-1.5 text-sm text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800 transition-colors"
                  >
                    <Store className="h-3 w-3 text-zinc-500" />
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Get Recommendations Button */}
          {!results && (
            <button
              onClick={() => handleSearch()}
              disabled={isLoading || !restaurantName.trim()}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-medium text-white hover:bg-emerald-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Finding best options...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Get Recommendations
                </>
              )}
            </button>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Results */}
          {results && (
            <div className="space-y-4">
              {/* Results Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-white">{results.restaurantName}</h3>
                  <p className="text-xs text-zinc-500">
                    {results.hasMenuData ? 'Verified nutrition data' : 'Estimated nutrition'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setResults(null);
                    setRestaurantName('');
                    setAddedCount(0);
                  }}
                  className="text-sm text-emerald-400 hover:text-emerald-300"
                >
                  Search again
                </button>
              </div>

              {/* Success Message */}
              {showSuccess && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                  {addedCount} item{addedCount > 1 ? 's' : ''} added to {mealType}
                </div>
              )}

              {/* Suggestions */}
              {results.suggestions.length > 0 ? (
                <div className="space-y-3">
                  {results.suggestions.map((suggestion, index) => (
                    <RestaurantSuggestionCard
                      key={index}
                      suggestion={suggestion}
                      restaurantName={results.restaurantName}
                      date={date}
                      mealType={mealType}
                      onAdded={handleItemAdded}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-sm text-zinc-500">
                  No recommendations found for this restaurant.
                </div>
              )}

              {/* Note */}
              {results.note && (
                <p className="text-xs text-zinc-500 italic">{results.note}</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-800 p-4 shrink-0">
          <p className="text-xs text-zinc-500 text-center">
            {results
              ? 'Tap + to add items to your log'
              : `Suggestions tailored to your ${mealType} goals`}
          </p>
        </div>
      </div>
    </div>
  );
}
