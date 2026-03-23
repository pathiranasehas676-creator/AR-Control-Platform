using UnityEngine;
using UnityEngine.Networking;
using System.Collections;
using System.Collections.Generic;

[System.Serializable]
public class VisemeData
{
    public float time;
    public string value;
}

[System.Serializable]
public class VisemeResponse
{
    public List<VisemeData> visemes;
}

public class AvatarLipSync : MonoBehaviour
{
    public SkinnedMeshRenderer characterMesh;
    public int mouthAVisemeIndex = 0;
    public int mouthOVisemeIndex = 1;
    
    private VisemeResponse currentVisemes;
    private bool isPlaying = false;
    private float startTime;

    public void StartLipSync(string jsonUrl)
    {
        StartCoroutine(DownloadVisemes(jsonUrl));
    }

    public void InitializeWithData(string jsonData)
    {
        currentVisemes = JsonUtility.FromJson<VisemeResponse>(jsonData);
        PlayLipSync();
    }

    IEnumerator DownloadVisemes(string url)
    {
        using (UnityWebRequest webRequest = UnityWebRequest.Get(url))
        {
            yield return webRequest.SendWebRequest();
            if (webRequest.result == UnityWebRequest.Result.Success)
            {
                InitializeWithData(webRequest.downloadHandler.text);
            }
        }
    }

    void PlayLipSync()
    {
        startTime = Time.time;
        isPlaying = true;
    }

    void Update()
    {
        if (!isPlaying || currentVisemes == null) return;

        float elapsedTime = Time.time - startTime;
        bool anyFound = false;

        foreach (var v in currentVisemes.visemes)
        {
            if (elapsedTime >= v.time && elapsedTime < v.time + 0.1f)
            {
                ApplyViseme(v.value);
                anyFound = true;
                break;
            }
        }

        if (!anyFound) ResetMouth();
        
        // Stop if past last viseme
        if (currentVisemes.visemes.Count > 0 && elapsedTime > currentVisemes.visemes[currentVisemes.visemes.Count - 1].time + 1.0f)
        {
            isPlaying = false;
        }
    }

    void ApplyViseme(string value)
    {
        if (value == "A") characterMesh.SetBlendShapeWeight(mouthAVisemeIndex, 100);
        if (value == "O") characterMesh.SetBlendShapeWeight(mouthOVisemeIndex, 100);
    }

    void ResetMouth()
    {
        characterMesh.SetBlendShapeWeight(mouthAVisemeIndex, 0);
        characterMesh.SetBlendShapeWeight(mouthOVisemeIndex, 0);
    }
}
