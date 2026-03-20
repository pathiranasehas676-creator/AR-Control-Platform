using UnityEngine;
using UnityEngine.XR.ARFoundation;
using System.Collections.Generic;

namespace Antigravity.AR
{
    public class ARPlacementManager : MonoBehaviour
    {
        public ARRaycastManager raycastManager;
        public GameObject placementIndicator;
        public LayerMask groundLayer;

        private Pose placementPose;
        private bool placementPoseIsValid;

        void Update()
        {
            UpdatePlacementPose();
            UpdatePlacementIndicator();
        }

        private void UpdatePlacementPose()
        {
            var screenCenter = Camera.main.ViewportToScreenPoint(new Vector2(0.5f, 0.5f));
            var hits = new List<ARRaycastHit>();
            raycastManager.Raycast(screenCenter, hits, UnityEngine.XR.ARSubsystems.TrackableType.Planes);

            placementPoseIsValid = hits.Count > 0;
            if (placementPoseIsValid)
            {
                placementPose = hits[0].pose;
            }
        }

        private void UpdatePlacementIndicator()
        {
            if (placementPoseIsValid)
            {
                placementIndicator.SetActive(true);
                placementIndicator.transform.SetPositionAndRotation(placementPose.position, placementPose.rotation);
            }
            else
            {
                placementIndicator.SetActive(false);
            }
        }
    }
}
