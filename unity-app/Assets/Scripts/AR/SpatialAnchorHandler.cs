using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;
using System.Collections.Generic;

namespace ArProject.AR
{
    /// <summary>
    /// V3: Persistence via Spatial Anchors.
    /// Handles placing and saving AR objects in real-world coordinates.
    /// </summary>
    public class SpatialAnchorHandler : MonoBehaviour
    {
        [SerializeField] private ARAnchorManager anchorManager;
        [SerializeField] private ARRaycastManager raycastManager;
        
        private List<ARAnchor> cachedAnchors = new List<ARAnchor>();

        void Awake()
        {
            if (anchorManager == null) anchorManager = GetComponent<ARAnchorManager>();
            if (raycastManager == null) raycastManager = GetComponent<ARRaycastManager>();
        }

        public ARAnchor CreateAnchorAt(Vector3 worldPosition, Quaternion rotation)
        {
            GameObject anchorObj = new GameObject("SpatialAnchor");
            anchorObj.transform.position = worldPosition;
            anchorObj.transform.rotation = rotation;

            ARAnchor anchor = anchorObj.AddComponent<ARAnchor>();
            cachedAnchors.Add(anchor);
            
            Debug.Log($"[Spatial] Anchor created at {worldPosition}. ✅");
            return anchor;
        }

        public void ClearAllAnchors()
        {
            foreach (var anchor in cachedAnchors)
            {
                if (anchor != null) Destroy(anchor.gameObject);
            }
            cachedAnchors.Clear();
        }

        // TODO: Integrate with Cloud Anchors if multi-user persistence is needed
    }
}
