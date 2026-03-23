using UnityEngine;
using UnityEngine.Networking;
using System.Collections;

namespace Antigravity.AI
{
    public class VoiceManager : MonoBehaviour
    {
        public static VoiceManager Instance;
        public AudioSource audioSource;

        void Awake()
        {
            if (Instance == null) Instance = this;
            else Destroy(gameObject);
        }

        public void PlayVoice(string url)
        {
            StartCoroutine(LoadAudio(url));
        }

        IEnumerator LoadAudio(string url)
        {
            if (audioSource == null)
            {
                Debug.LogError("[AI] AudioSource is missing in VoiceManager!");
                yield break;
            }

            using (UnityWebRequest www = UnityWebRequestMultimedia.GetAudioClip(url, AudioType.WAV))
            {
                yield return www.SendWebRequest();

                if (www.result == UnityWebRequest.Result.Success)
                {
                    audioSource.clip = DownloadHandlerAudioClip.GetContent(www);
                    audioSource.Play();
                }
                else
                {
                    Debug.LogError("[AI] Voice Download Error: " + www.error + " URL: " + url);
                }
            }
        }
    }
}
