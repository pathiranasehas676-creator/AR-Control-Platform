using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

/// <summary>
/// V2: Image Tracking Controller — detects reference images of Sri Lanka heritage
/// sites and automatically triggers the correct AR scene for that place.
/// 
/// Setup in Unity:
/// 1. Create XR Reference Image Library (XR → Reference Image Library)
/// 2. Add images: Sigiriya.jpg, Polonnaruwa.jpg, Kandy.jpg etc.
///    Name each image exactly as the backend place name (e.g. "Sigiriya")
/// 3. Assign ARTrackedImageManager on this GameObject
/// </summary>
[RequireComponent(typeof(ARTrackedImageManager))]
public class ImageTrackingController : MonoBehaviour
{
    [Header("AR Components")]
    [SerializeField] ARTrackedImageManager imageManager;
    [SerializeField] ARSceneController     sceneController;

    [Header("Settings")]
    [SerializeField] string defaultMode     = "tourist";
    [SerializeField] string defaultLanguage = "english";

    private readonly HashSet<string> _activePlaces = new();

    void OnEnable()  => imageManager.trackedImagesChanged += OnImagesChanged;
    void OnDisable() => imageManager.trackedImagesChanged -= OnImagesChanged;

    void OnImagesChanged(ARTrackedImagesChangedEventArgs args)
    {
        // New image detected → trigger AR scene
        foreach (var img in args.added)
        {
            string place = img.referenceImage.name;
            if (_activePlaces.Contains(place)) continue;
            _activePlaces.Add(place);

            Debug.Log($"[ImageTracking] Detected: {place}");
            sceneController.LoadARScene(place, defaultMode, defaultLanguage, img.transform.position);
        }

        // Image moved → update 3D model position
        foreach (var img in args.updated)
        {
            if (img.trackingState == TrackingState.Tracking)
                sceneController.UpdateModelPosition(img.referenceImage.name, img.transform.position);
        }

        // Image lost → optional: hide model
        foreach (var img in args.removed)
        {
            _activePlaces.Remove(img.referenceImage.name);
        }
    }
}
