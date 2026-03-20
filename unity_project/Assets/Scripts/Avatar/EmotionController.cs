using UnityEngine;
using System.Threading.Tasks;

namespace Antigravity.Avatar
{
    public class EmotionController : MonoBehaviour
    {
        public SkinnedMeshRenderer faceMesh;
        
        public enum Emotion { Neutral, Happy, Surprised, Serious }

        public void SetEmotion(Emotion emotion)
        {
            // Simple BlendShape mapping (Indices should be verified in Unity)
            switch (emotion)
            {
                case Emotion.Happy: faceMesh.SetBlendShapeWeight(1, 100); break;
                case Emotion.Surprised: faceMesh.SetBlendShapeWeight(2, 100); break;
                default: faceMesh.SetBlendShapeWeight(1, 0); faceMesh.SetBlendShapeWeight(2, 0); break;
            }
        }
    }
}
