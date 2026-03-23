using UnityEngine;
using System.Threading.Tasks;
using GLTFast;

namespace Antigravity.AI
{
    public class ModelLoader : MonoBehaviour
    {
        public static ModelLoader Instance;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public async void LoadModel(string url)
        {
            var gltf = new GltfImport();
            bool success = await gltf.Load(url);

            if (success)
            {
                await gltf.InstantiateMainSceneAsync(new GameObject("Historical_Model").transform);
            }
            else
            {
                Debug.LogError("ModelLoader Error: Failed to load " + url);
            }
        }
    }
}
