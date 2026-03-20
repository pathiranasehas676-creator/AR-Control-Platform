using System;

namespace Antigravity.Core
{
    [Serializable]
    public class HistoricalResponse
    {
        public string jobId;
        public string narrative;
        public string voiceUrl;
        public string modelUrl;
        public string status;
    }

    [Serializable]
    public class GenerationRequest
    {
        public string place;
    }
}
