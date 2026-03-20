const axios = require('axios');

const testMasterPrompt = async () => {
    const url = 'http://localhost:3005/api/generate-full-ar';
    const payload = {
        placeName: 'Sigiriya',
        mode: 'Tourist',
        lat: 7.957,
        lng: 80.760
    };

    console.log('Sending request to /api/generate-full-ar...');
    try {
        const response = await axios.post(url, payload);
        console.log('Response Status:', response.status);
        console.log('Generated AR Data:');
        console.log(JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error('Error testing Master Prompt:', error.response ? error.response.data : error.message);
    }
};

testMasterPrompt();
