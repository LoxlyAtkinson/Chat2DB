using System.ComponentModel.DataAnnotations;

namespace DatabaseChatApp.Api.Contracts;

public sealed class ValidateFilesRequest
{
    [Required]
    public IReadOnlyList<Guid> FileIds { get; init; } = Array.Empty<Guid>();
}