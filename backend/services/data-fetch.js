const fetch = require('node-fetch');

// 1. Wikipedia Fact Fetching with Accuracy Guard
const fetchPlaceHistory = async (placeName) => {
  try {
    const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(placeName)}`;
    const response = await fetch(wikiUrl);
    
    if (!response.ok) {
        throw new Error(`Wikipedia response was ${response.status} for ${placeName}`);
    }

    const data = await response.json();
    
    // Check if the page is a disambiguation or not found
    if (data.type === 'disambiguation') {
        throw new Error(`Place name "${placeName}" is too vague. Please be more specific.`);
    }

    return {
      extract: data.extract,
      thumbnail: data.thumbnail ? data.thumbnail.source : null,
      fullTitle: data.title
    };

  } catch (error) {
    console.warn(`Wikipedia search failed for "${placeName}":`, error.message);
    return null;
  }
};

// 2. Unsplash Image Fetching for Landscape/Video Format
const fetchPlaceImages = async (placeName) => {
  try {
    const accessKey = process.env.UNSPLASH_ACCESS_KEY;
    const unsplashUrl = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(placeName + ' historical place tourism landscape')}&orientation=landscape&per_page=5&client_id=${accessKey}`;
    
    const response = await fetch(unsplashUrl);
    
    if (!response.ok) {
        throw new Error(`Unsplash response was ${response.status}`);
    }

    const data = await response.json();
    return data.results.map(img => ({
      url: img.urls.regular,
      alt: img.alt_description,
      attribution: img.user.name
    }));

  } catch (error) {
    console.warn(`Unsplash search failed for "${placeName}":`, error.message);
    return [];
  }
};

module.exports = { fetchPlaceHistory, fetchPlaceImages };
