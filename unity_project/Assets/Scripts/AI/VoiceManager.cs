using UnityEngine;
using UnityEngine.Networking;
using System.Threading.Tasks;

namespace Antigravity.AI
{
    public class VoiceManager : MonoBehaviour
    {
        public AudioSource audioSource;

        public async Task PlayVoiceFromURL(string url)
        {
            using (UnityWebRequest www = UnityWebRequestMultimedia.GetAudioClip(url, AudioType.WAV))
            {
                await www.SendWebRequest();

                if (www.result == UnityWebRequest.Result.Success)
                {
                    AudioClip clip = DownloadHandlerAudioClip.GetContent(www);
                    audioSource.clip = clip;
                    audioSource.Play();
                }
            }
        }
    }
}
