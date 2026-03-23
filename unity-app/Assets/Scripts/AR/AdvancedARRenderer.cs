using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.AI;
using UnityEngine.VFX;
using GLTFast; 
using System.Threading.Tasks;

namespace Antigravity.AR
{
    [RequireComponent(typeof(ARMeshManager))]
    public class AdvancedARRenderer : MonoBehaviour
    {
        [Header("AR Environment Systems")]
        public ARMeshManager meshManager;
        public ARPlaneManager planeManager;

        [Header("AI & Navigation")]
        public NavMeshSurface arNavMeshSurface; 
        public GameObject avatarPrefab;

        [Header("Visual Effects (Time-Travel)")]
        public VisualEffect materializeVFX; 

        private GameObject currentAvatar;
        private GameObject currentHistoricalSite;

        void Start()
        {
            if (meshManager != null)
                meshManager.meshesChanged += OnEnvironmentMeshesChanged;
        }

        private void OnEnvironmentMeshesChanged(ARMeshesChangedEventArgs args)
        {
            if (arNavMeshSurface != null)
            {
                // Real-time NavMesh baking for the physical room
                arNavMeshSurface.BuildNavMesh();
            }
        }

        public async Task StreamHistoricalReconstruction(string glbUrl, Vector3 targetPosition, Quaternion targetRotation)
        {
            Debug.Log("Streaming God-Tier 3D Content: " + glbUrl);

            if (currentHistoricalSite != null) Destroy(currentHistoricalSite);

            currentHistoricalSite = new GameObject("Historical_Site_Container");
            currentHistoricalSite.transform.position = targetPosition;
            currentHistoricalSite.transform.rotation = targetRotation;

            if (materializeVFX != null)
            {
                materializeVFX.transform.position = targetPosition;
                materializeVFX.Play();
            }

            var gltf = new GltfImport();
            bool success = await gltf.Load(glbUrl);

            if (success)
            {
                await gltf.InstantiateMainSceneAsync(currentHistoricalSite.transform);
                Debug.Log("Materialization Complete!");
            }
        }

        public void SpawnSmartAvatar(Vector3 spawnPosition)
        {
            if (currentAvatar != null) Destroy(currentAvatar);

            currentAvatar = Instantiate(avatarPrefab, spawnPosition, Quaternion.identity);
            
            // Auto-trigger walk-to-user logic
            NavMeshAgent agent = currentAvatar.GetComponent<NavMeshAgent>();
            if (agent != null)
            {
                agent.SetDestination(Camera.main.transform.position);
            }
        }
    }
}
