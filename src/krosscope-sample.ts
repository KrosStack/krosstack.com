// What KrosScope 0.2.0 answers about the sample project in its own repository (154 files): for each file, which other
// files a change to it touches, and over how many steps. Shown are Task.kt, TaskId.kt and TaskStore.kt, on which much
// depends, and everything a change to them touches, so every answer is whole.

export interface SampleFile {
  name: string;
  /** The name of each file a change touches, and how many steps away it is. */
  affects: Readonly<Record<string, number>>;
}

export interface SampleModule {
  name: string;
  files: readonly SampleFile[];
}

/** The file that is picked when the page opens. */
export const FIRST_FILE = "Task.kt";

export const SAMPLE_MODULES: readonly SampleModule[] = [
  {
    name: "core/model",
    files: [
      { name: "Task.kt", affects: { "TaskCreator.kt": 1, "TaskCreatorTest.kt": 1, "Exporter.java": 1, "LegacyTaskFormatter.java": 1, "CsvExporter.kt": 1, "ExportRegistry.kt": 1, "LegacyTaskFormatterTest.java": 1, "TaskFixtures.kt": 1, "TaskRepository.kt": 1, "TaskRowMapper.kt": 1, "TaskRowMapperTest.kt": 1, "TaskRepositoryTest.kt": 1, "DesktopApp.kt": 1, "TaskDetailActivity.kt": 1, "TaskListViewModel.kt": 1, "FakeTaskStore.kt": 1, "TaskListViewModelTest.kt": 1, "TaskChecksums.kt": 1, "TaskChecksumsTest.kt": 1, "TaskDtoMapper.kt": 1, "SyncEngineTest.kt": 1, "TaskDtoMapperTest.kt": 1, "TaskCard.kt": 1, "NextUpCard.kt": 2, "SyncServiceClient.kt": 6 } },
      { name: "TaskId.kt", affects: { "MainActivity.kt": 1, "TaskCreator.kt": 1, "TaskCreatorTest.kt": 1, "TaskFixtures.kt": 1, "TaskRepository.kt": 1, "TaskRowMapper.kt": 1, "TaskRowMapperTest.kt": 1, "TaskRepositoryTest.kt": 1, "DesktopApp.kt": 1, "TaskAdapter.kt": 1, "TaskDetailActivity.kt": 1, "TaskListFragment.kt": 1, "TaskListUiState.kt": 1, "TaskListViewModel.kt": 1, "FakeTaskStore.kt": 1, "TaskListViewModelTest.kt": 1, "TaskChecksumsTest.kt": 1, "TaskDtoMapper.kt": 1, "SyncEngineTest.kt": 1, "TaskDtoMapperTest.kt": 1, "SyncServiceClient.kt": 7 } },
      { name: "TaskStore.kt", affects: { "NextUpCard.kt": 1, "TaskCreator.kt": 1, "TaskTideApp.kt": 1, "TaskCreatorTest.kt": 1, "TaskRepository.kt": 1, "TaskDetailActivity.kt": 1, "TaskListViewModel.kt": 1, "TaskStoreProvider.kt": 1, "FakeTaskStore.kt": 1, "DesktopModule.kt": 2, "SyncEngine.kt": 2, "SyncEngineTest.kt": 2, "SyncServiceClient.kt": 7 } },
    ],
  },
  {
    name: "feature/tasks",
    files: [
      { name: "TaskAdapter.kt", affects: {} },
      { name: "TaskDetailActivity.kt", affects: { "MainActivity.kt": 1 } },
      { name: "TaskListFragment.kt", affects: { "MainActivity.kt": 4 } },
      { name: "TaskListUiState.kt", affects: {} },
      { name: "TaskListViewModel.kt", affects: {} },
      { name: "TaskStoreProvider.kt", affects: { "TaskTideApp.kt": 1 } },
      { name: "FakeTaskStore.kt", affects: {} },
      { name: "TaskListViewModelTest.kt", affects: {} },
    ],
  },
  {
    name: "app",
    files: [
      { name: "ExportProvider.kt", affects: {} },
      { name: "MainActivity.kt", affects: {} },
      { name: "NextUpCard.kt", affects: {} },
      { name: "SyncServiceClient.kt", affects: {} },
      { name: "TaskCreator.kt", affects: {} },
      { name: "TaskTideApp.kt", affects: {} },
      { name: "TaskCreatorTest.kt", affects: {} },
    ],
  },
  {
    name: "core/legacy",
    files: [
      { name: "Exporter.java", affects: {} },
      { name: "LegacyTaskFormatter.java", affects: { "TaskDetailActivity.kt": 1, "TaskListViewModel.kt": 1 } },
      { name: "CsvExporter.kt", affects: {} },
      { name: "ExportRegistry.kt", affects: { "ExportProvider.kt": 1, "TaskListViewModel.kt": 1 } },
      { name: "LegacyTaskFormatterTest.java", affects: {} },
      { name: "TaskFixtures.kt", affects: {} },
    ],
  },
  {
    name: "data/db",
    files: [
      { name: "TaskRepository.kt", affects: { "TaskTideApp.kt": 1, "DesktopModule.kt": 1, "SyncEngine.kt": 1, "SyncEngineTest.kt": 1, "SyncServiceClient.kt": 6 } },
      { name: "TaskRowMapper.kt", affects: { "SyncServiceClient.kt": 7 } },
      { name: "TaskRowMapperTest.kt", affects: {} },
      { name: "TaskRepositoryTest.kt", affects: {} },
    ],
  },
  {
    name: "sync/engine",
    files: [
      { name: "SyncEngine.kt", affects: { "TaskTideApp.kt": 1, "DesktopModule.kt": 1, "SyncEngineProvider.kt": 1, "SyncServiceClient.kt": 5 } },
      { name: "TaskDtoMapper.kt", affects: { "SyncServiceClient.kt": 6 } },
      { name: "SyncEngineTest.kt", affects: {} },
      { name: "TaskDtoMapperTest.kt", affects: {} },
    ],
  },
  {
    name: "desktop",
    files: [
      { name: "DesktopApp.kt", affects: {} },
      { name: "DesktopModule.kt", affects: {} },
    ],
  },
  {
    name: "native/bridge",
    files: [
      { name: "TaskChecksums.kt", affects: {} },
      { name: "TaskChecksumsTest.kt", affects: {} },
    ],
  },
  {
    name: "sync/service",
    files: [
      { name: "SyncEngineProvider.kt", affects: { "TaskTideApp.kt": 1, "SyncServiceClient.kt": 5 } },
    ],
  },
  {
    name: "ui/shared",
    files: [
      { name: "TaskCard.kt", affects: { "NextUpCard.kt": 1, "DesktopApp.kt": 1 } },
    ],
  },
];
