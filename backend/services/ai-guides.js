const axios = require('axios');

/**
 * AI Historical Guide Service
 * Generates character-driven scripts for AR NPCs (Historical Figures).
 */
const generateGuideScript = async (placeName, characterName = "Ancient Architect") => {
    // In production, this would call OpenAI with a specific System Prompt 
    // to roleplay as the historical figure.
    
    const prompt = `You are ${characterName} from ${placeName}. Talk to a modern visitor in the first person. 
    Explain one secret about the construction of this place in 2-3 sentences.`;

    try {
        // Mocking the OpenAI response for now
        const mockResponse = {
            character: characterName,
            text: `Welcome, traveler. I am the one who designed these stone gardens. Did you know that the water flows here entirely by gravity, even after 15 centuries? Look closely at the cisterns above you.`,
            audioInstructions: "Speak with a deep, wise tone. Pause for 2 seconds after the question."
        };

        return mockResponse;
    } catch (error) {
        console.error("AI Guide generation failed:", error);
        return null;
    }
};

/**
 * Assign a 3D Avatar to the AR Package
 */
const assignAvatar = (placeName) => {
    const avatars = {
        "sigiriya": {
            model: "models/king_kashyapa.glb",
            animations: ["greet", "point_to_rock", "idle"],
            positionOffset: [2, 0, 5] // 2 meters to the right, 5 meters forward from anchor
        },
        "default": {
            model: "models/generic_monk.glb",
            animations: ["meditate", "walk"],
            positionOffset: [0, 0, 3]
        }
    };

    return avatars[placeName.toLowerCase()] || avatars["default"];
};

module.exports = { generateGuideScript, assignAvatar };
