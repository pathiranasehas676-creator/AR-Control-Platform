const admin = require('firebase-admin');

/**
 * Global CDN & Asset Delivery Service
 * Manages public access and caching for heavy 3D models and textures.
 */
const getPublicAssetUrl = async (filePath) => {
    const bucket = admin.storage().bucket();
    const file = bucket.file(filePath);

    // In a real production environment, this would return a CDN URL (e.g., Cloud CDN)
    // For Firebase, we can generate a signed URL or make the file public.
    
    try {
        const [url] = await file.getSignedUrl({
            action: 'read',
            expires: '03-17-2027' // Long-term expiration
        });
        
        return url;
    } catch (error) {
        console.error(`Failed to get public URL for ${filePath}:`, error.message);
        return `https://storage.googleapis.com/${bucket.name}/${filePath}`; // Fallback
    }
};

/**
 * Bundle AR links for the manifest
 */
const generateCdnManifest = async (assets) => {
    const manifest = {};
    for (const [key, path] of Object.entries(assets)) {
        if (typeof path === 'string') {
            manifest[key] = await getPublicAssetUrl(path);
        } else if (Array.isArray(path)) {
            manifest[key] = await Promise.all(path.map(p => getPublicAssetUrl(p)));
        } else {
            manifest[key] = path; // Keep as is if not a path string
        }
    }
    return manifest;
};

module.exports = { getPublicAssetUrl, generateCdnManifest };
