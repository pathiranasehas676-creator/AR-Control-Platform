using UnityEngine;
using Cinemachine;
using System.Collections;

public class AIDirector : MonoBehaviour
{
    public CinemachineVirtualCamera idleCam;
    public CinemachineVirtualCamera closeUpCam;
    public CinemachineVirtualCamera wideCam;

    public void TriggerShot(string shotType)
    {
        ResetCams();
        switch (shotType.ToLower())
        {
            case "closeup":
                closeUpCam.Priority = 20;
                break;
            case "wide":
                wideCam.Priority = 20;
                break;
            default:
                idleCam.Priority = 20;
                break;
        }
    }

    void ResetCams()
    {
        idleCam.Priority = 10;
        closeUpCam.Priority = 10;
        wideCam.Priority = 10;
    }

    public void DirectBasedOnText(string text)
    {
        // Simple heuristic: if text mentions 'architecture' or 'view', go wide.
        // If it starts with emotion tag like [SMILE], go closeup.
        if (text.Contains("[SMILE]") || text.Contains("[AWE]"))
        {
            TriggerShot("closeup");
        }
        else if (text.Contains("view") || text.Contains("ancient"))
        {
            TriggerShot("wide");
        }
    }
}
