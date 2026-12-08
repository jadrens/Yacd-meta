import Config from '~/components/config/Config';
import { getAccent, getClashAPIConfig, getTheme } from '~/store/app';
import { getConfigs } from '~/store/configs';
import { connect } from '~/store/StateProvider';
import { State } from '~/store/types';

const mapState = (state: State) => ({
  configs: getConfigs(state),
  apiConfig: getClashAPIConfig(state),
  theme: getTheme(state),
  accent: getAccent(state),
});

export default connect(mapState)(Config);
