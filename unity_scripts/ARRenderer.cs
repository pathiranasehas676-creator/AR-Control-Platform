using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;
using System.Collections.Generic;

/**
 * ARRenderer.cs
 * Handles 3D Model spawning, AR Anchors, and preventing duplicate objects.
 */
public class ARRenderer : MonoBehaviour
{
    [Header("AR Foundation")]
    public ARAnchorManager anchorManager;
    public ARRaycastManager raycastManager;

    [Header("Prefabs")]
    public GameObject avatarPrefab; // 3D Avatar (King/Guide)
    public GameObject historicalImagePrefab; // Quad with the reconstruction texture

    [Header("Placement Settings")]
    public float anchorOffsetForward = 2.0f;
    public float anchorOffsetRight = 1.0f;

    private bool contentAlreadySpawned = false;
    private GameObject currentAvatar;
    private GameObject currentImage;

    /**
     * Called by ARContentLoader when data and assets are ready.
     */
    public void OnContentReady(ARContentLoader.ARData data)
    {
        // MEMORY MANAGEMENT: Clear old content before spawning new
        ResetExperience();

        // We place the content in front of the camera's current position
        Transform camTransform = Camera.main.transform;
        Vector3 spawnPos = camTransform.position + (camTransform.forward * anchorOffsetForward);
        Quaternion spawnRot = Quaternion.Euler(0, camTransform.rotation.eulerAngles.y, 0);

        // CREATE ANCHOR FOR STABILITY
        ARAnchor anchor = anchorManager.AddAnchor(new Pose(spawnPos, spawnRot));
        if (anchor == null)
        {
            Debug.LogError("Failed to create AR Anchor. Content might drift.");
            SpawnContent(spawnPos, spawnRot, null);
        }
        else
        {
            SpawnContent(Vector3.zero, Quaternion.identity, anchor.transform);
        }

        contentAlreadySpawned = true;
        
        // Notify UI to start experience (music/narration/subtitles)
        GetComponent<ARUIManager>().SetupHUD(data);
        GetComponent<ARUIManager>().StartExperience();
    }

    private void SpawnContent(Vector3 pos, Quaternion rot, Transform parent)
    {
        // Spawn Avatar
        currentAvatar = Instantiate(avatarPrefab, pos, rot, parent);
        currentAvatar.transform.localPosition = new Vector3(anchorOffsetRight, 0, 0); // Offset from center
        
        // Trigger Greet Animation
        Animator anim = currentAvatar.GetComponent<Animator>();
        if (anim != null) anim.SetTrigger("Greet");

        // Spawn Image
        currentImage = Instantiate(historicalImagePrefab, pos, rot, parent);
        currentImage.transform.localPosition = new Vector3(0, 1.5f, 0.5f); // Floating in front

        Debug.Log("AR Experience Spawned successfully.");
    }

    /**
     * Set Avatar Animation State
     */
    public void SetAvatarTalking(bool isTalking)
    {
        if (currentAvatar == null) return;
        Animator anim = currentAvatar.GetComponent<Animator>();
        if (anim != null)
        {
            anim.SetBool("isTalking", isTalking);
        }
    }

    /**
     * Reset the experience (e.g. for a new scan)
     */
    public void ResetExperience()
    {
        if (currentAvatar != null) Destroy(currentAvatar);
        if (currentImage != null) Destroy(currentImage);
        
        // Proper Memory Cleanup
        Resources.UnloadUnusedAssets();
        System.GC.Collect();

        contentAlreadySpawned = false;
    }
}
