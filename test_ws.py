import asyncio
import websockets
import json

async def test_streaming():
    uri = "ws://localhost:8000/ws/stream/live"
    try:
        async with websockets.connect(uri) as websocket:
            print("Connected to WebSocket ✅")
            
            # Request generation for a place
            await websocket.send(json.dumps({
                "place": "Sigiriya",
                "mode": "tourist",
                "language": "english"
            }))
            
            print("Sent request for Sigiriya...")
            
            async for message in websocket:
                data = json.loads(message)
                if data["type"] == "text_chunk":
                    print(data["content"], end="", flush=True)
                elif data["type"] == "audio_chunk":
                    print(f"\n[Audio Chunk {data['index']}] {data['url']}")
                elif data["type"] == "final_result":
                    print("\n\n--- Done ---")
                    print(f"Audio: {data['audio_url']}")
                    print(f"Model: {data['model_url']}")
                    break
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_streaming())
