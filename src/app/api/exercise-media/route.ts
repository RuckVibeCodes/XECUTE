import { NextRequest, NextResponse } from 'next/server';
import { getExerciseImageUrl, getExerciseVideoUrl, getMuscleWikiHeaders } from '@/lib/exercises/musclewiki';
import type { Gender, MediaView } from '@/lib/exercises/musclewiki';

export const dynamic = 'force-dynamic';

/**
 * Proxy endpoint for MuscleWiki exercise media
 * Keeps RapidAPI key server-side while serving images/videos to client
 *
 * Usage:
 * GET /api/exercise-media?exercise=barbell_bench_press&type=image&gender=male&view=front
 * GET /api/exercise-media?exercise=barbell_bench_press&type=video&gender=female
 * GET /api/exercise-media?url=https://musclewiki-api.p.rapidapi.com/media/videos/...
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  // Check if a direct URL is provided (for dynamically fetched exercises)
  const directUrl = searchParams.get('url');

  const exerciseId = searchParams.get('exercise');
  const mediaType = searchParams.get('type') || 'image'; // 'image' or 'video'
  const gender = (searchParams.get('gender') || 'male') as Gender;
  const view = (searchParams.get('view') || 'front') as MediaView;

  if (!exerciseId && !directUrl) {
    return NextResponse.json({ error: 'Exercise ID or URL required' }, { status: 400 });
  }

  const rapidApiKey = process.env.MUSCLEWIKI_RAPIDAPI_KEY;
  if (!rapidApiKey) {
    return NextResponse.json({ error: 'MuscleWiki API not configured' }, { status: 503 });
  }

  // Get the appropriate URL
  let mediaUrl: string | null;

  if (directUrl) {
    // Validate that the URL is from MuscleWiki
    if (!directUrl.includes('musclewiki')) {
      return NextResponse.json({ error: 'Invalid media URL' }, { status: 400 });
    }
    mediaUrl = directUrl;
  } else if (mediaType === 'video') {
    mediaUrl = getExerciseVideoUrl(exerciseId!, gender);
  } else {
    mediaUrl = getExerciseImageUrl(exerciseId!, gender, view);
  }

  if (!mediaUrl) {
    return NextResponse.json({ error: 'Exercise media not found' }, { status: 404 });
  }

  try {
    // Fetch from MuscleWiki with RapidAPI headers
    const response = await fetch(mediaUrl, {
      headers: getMuscleWikiHeaders(),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch media' },
        { status: response.status }
      );
    }

    // Get the media data
    const buffer = await response.arrayBuffer();

    // Determine content type - check if it's an mp4 video
    let contentType = response.headers.get('content-type');
    if (!contentType) {
      // Infer from URL extension
      if (mediaUrl.endsWith('.mp4')) {
        contentType = 'video/mp4';
      } else if (mediaUrl.endsWith('.gif')) {
        contentType = 'image/gif';
      } else if (mediaUrl.endsWith('.webm')) {
        contentType = 'video/webm';
      } else if (mediaType === 'video') {
        contentType = 'video/mp4'; // Default for videos
      } else {
        contentType = 'image/jpeg';
      }
    }

    // Return the media with proper headers and caching
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800', // Cache 1 day client, 7 days CDN
        'Accept-Ranges': 'bytes', // Enable video seeking
      },
    });
  } catch (error) {
    console.error('Error fetching exercise media:', error);
    return NextResponse.json(
      { error: 'Failed to fetch media' },
      { status: 500 }
    );
  }
}
