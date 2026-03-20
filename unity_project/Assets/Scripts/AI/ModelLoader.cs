using UnityEngine;
using GLTFast;
using System.Threading.Tasks;

namespace Antigravity.AI
{
    public class ModelLoader : MonoBehaviour
    {
        public async Task<GameObject> LoadModelAsync(string url, Transform parent)
        {
            var gltf = new GltfImport();
            bool success = await gltf.Load(url);

            if (success)
            {
                var container = new GameObject("GLTF_Model");
                container.transform.SetParent(parent);
                await gltf.InstantiateMainSceneAsync(container.transform);
                return container;
            }
            
            Debug.LogError("GLTFast Error: Failed to load " + url);
            return null;
        }
    }
}
