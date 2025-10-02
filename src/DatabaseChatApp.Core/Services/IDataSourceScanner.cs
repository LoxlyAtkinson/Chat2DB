using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Storage;

namespace DatabaseChatApp.Core.Services;

public interface IDataSourceScanner
{
    Task<DataSourceScanResult> ScanAsync(string rootPath, CancellationToken cancellationToken = default);
}
