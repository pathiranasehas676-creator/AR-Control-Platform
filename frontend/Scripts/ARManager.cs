using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;
using UnityEngine.Video;
using System.Collections.Generic;

public class ARManager : MonoBehaviour {
    [Header("AR References")]
    public ARRaycastManager raycastManager;
    public GameObject videoPlanePrefab; // Prefab with VideoPlayer and MeshRenderer

    private GameObject currentVideoPlane;
    private VideoPlayer videoPlayer;
    private List<ARRaycastHit> hits = new List<ARRaycastHit>();

    public void PlaceVideo(string url) {
        // Start waiting for surface tap
        Debug.Log("AR Mode: Waiting for surface tap to place video: " + url);
        // This could be triggered by a button click then a screen tap
    }

    void Update() {
        if (Input.touchCount > 0 && currentVideoPlane == null) {
            Touch touch = Input.GetTouch(0);
            
            if (touch.phase == TouchPhase.Began) {
                if (raycastManager.Raycast(touch.position, hits, TrackableType.PlaneWithinPolygon)) {
                    Pose hitPose = hits[0].pose;
                    
                    // Create Video Plane at hit position
                    currentVideoPlane = Instantiate(videoPlanePrefab, hitPose.position, hitPose.rotation);
                    videoPlayer = currentVideoPlane.GetComponent<VideoPlayer>();
                    
                    // Set URL and Play
                    // The URL comes from the API status 'videoUrl'
                    // videoPlayer.url = storedVideoUrl;
                    videoPlayer.Play();
                    
                    Debug.Log("Video placed in AR space successfully!");
                }
            }
        }
    }

    public void ResetAR() {
        if (currentVideoPlane != null) {
            Destroy(currentVideoPlane);
            currentVideoPlane = null;
        }
    }
}
