using System;
using System.Collections.Concurrent;
using DatabaseChatApp.Core.Models;
using System.Collections.Generic;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Storage;

namespace DatabaseChatApp.Infrastructure.Services.DataSources;

public sealed class InMemoryDataSourceCatalog : IDataSourceCatalog
{
    private readonly ConcurrentDictionary<Guid, DataSourceScanResult> _store = new();

    public void Save(DataSourceScanResult result)
    {
        _store[result.Id] = result;
    }

    public bool TryGet(Guid id, out DataSourceScanResult? result)
    {
        return _store.TryGetValue(id, out result);
    }

    public IReadOnlyList<DataSourceScanResult> List()
    {
        return _store.Values.ToArray();
    }

    public void UpdateTags(Guid fileId, IEnumerable<string> tags)
    {
        foreach (var scan in _store.Values)
        {
            var updatedFiles = scan.Files.Select(f => f.Id == fileId ? f with { Tags = tags.ToList() } : f).ToList();
            if (updatedFiles.Any(f => f.Id == fileId))
            {
                var updatedScan = scan with { Files = updatedFiles };
                _store[scan.Id] = updatedScan;
            }
        }
    }

    public void UpdateDescription(Guid fileId, string description)
    {
        foreach (var scan in _store.Values)
        {
            var updatedFiles = scan.Files.Select(f => f.Id == fileId ? f with { Description = description } : f).ToList();
            if (updatedFiles.Any(f => f.Id == fileId))
            {
                var updatedScan = scan with { Files = updatedFiles };
                _store[scan.Id] = updatedScan;
            }
        }
    }

    public IReadOnlyList<DataFileDescriptor> GetByTags(IEnumerable<string> tags)
    {
        var tagSet = new HashSet<string>(tags);
        return _store.Values.SelectMany(s => s.Files).Where(f => f.Tags != null && f.Tags.Any(tagSet.Contains)).ToList();
    }

    public IReadOnlyList<DataFileDescriptor> GetByHealthStatus(string healthStatus)
    {
        return _store.Values.SelectMany(s => s.Files).Where(f => f.HealthStatus == healthStatus).ToList();
    }

    public IReadOnlyList<string> GetAvailableTags()
    {
        return _store.Values.SelectMany(s => s.Files).SelectMany(f => f.Tags ?? Array.Empty<string>()).Distinct().ToList();
    }

    public void UpdateValidationResult(Guid fileId, DataSourceValidationResult result)
    {
        foreach (var scan in _store.Values)
        {
            var updatedFiles = scan.Files.Select(f => f.Id == fileId ? f with {
                HealthStatus = result.HealthStatus,
                ValidationMessage = result.ValidationMessage,
                LastValidated = result.ValidatedAt
            } : f).ToList();
            if (updatedFiles.Any(f => f.Id == fileId))
            {
                var updatedScan = scan with { Files = updatedFiles };
                _store[scan.Id] = updatedScan;
            }
        }
    }
}
