using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Storage;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Interface for validating data source health and integrity.
/// </summary>
public interface IDataSourceValidator
{
    Task<DataSourceValidationResult> ValidateAsync(DataFileDescriptor file, CancellationToken cancellationToken);
    Task<IReadOnlyList<DataSourceValidationResult>> ValidateBatchAsync(IEnumerable<DataFileDescriptor> files, CancellationToken cancellationToken);
}
