using System;
using System.Collections.Generic;
using DatabaseChatApp.Core.Storage;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services
{
    public interface IDataSourceCatalog
    {
        void Save(DataSourceScanResult result);
        bool TryGet(Guid id, out DataSourceScanResult? result);
        IReadOnlyList<DataSourceScanResult> List();

        void UpdateTags(Guid fileId, IEnumerable<string> tags);
        void UpdateDescription(Guid fileId, string description);
        IReadOnlyList<DataFileDescriptor> GetByTags(IEnumerable<string> tags);
        IReadOnlyList<DataFileDescriptor> GetByHealthStatus(string healthStatus);
        IReadOnlyList<string> GetAvailableTags();
        void UpdateValidationResult(Guid fileId, DataSourceValidationResult result);
    }
}
