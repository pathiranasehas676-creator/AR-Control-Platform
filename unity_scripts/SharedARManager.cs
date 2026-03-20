using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;
using System.Collections.Generic;

/**
 * Shared AR Session Manager (Unity side)
 * Logic for syncing the AR Reconstruction across multiple users.
 */
public class SharedARManager : MonoBehaviour
{
    public ARAnchorManager anchorManager;
    public GameObject historicalModelPrefab;

    // In a real app, use Photon Realtime or Unity Netcode here
    private string currentSessionId;

    public void JoinSession(string sessionId)
    {
        currentSessionId = sessionId;
        Debug.Log("Joining Shared AR Session: " + sessionId);
        // Sync anchors from the host
    }

    public void SyncHistoricalAnchor(Pose pose)
    {
        // When the host places the palace, other users get the same pose
        GameObject model = Instantiate(historicalModelPrefab, pose.position, pose.rotation);
        Debug.Log("Historical Model Synced for all users.");
    }
}
