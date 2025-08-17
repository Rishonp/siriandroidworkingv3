class GoogleAssistantHandler {
    async callFastAPI(itemName) {
        try {
            const response = await fetch('https://your-fastapi-url.com/api/add-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: itemName,
                    timestamp: new Date().toISOString(),
                    source: 'google_assistant'
                }),
            });

            const result = await response.json();
            console.log('Data added successfully:', result);
        } catch (error) {
            console.error('Error calling FastAPI:', error);
        }
    }
}

export default new GoogleAssistantHandler();